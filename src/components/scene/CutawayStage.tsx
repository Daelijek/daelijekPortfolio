'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import Image from 'next/image';
import { useThemeAudio } from '@/context/ThemeAudioContext';
import { startAnimationLoop, FPS_BY_TIER } from '@/lib/animationLoop';
import { themeRgb } from '@/lib/constellation';
import type { CutawayScene } from './cutawayScene';
import { createSpeedProbe } from './speedProbe';
import { STEP_IDS, STEP_RANGE, posterAt, stepAt, type StepId } from './timeline';

const REDUCE = '(prefers-reduced-motion: reduce)';
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(REDUCE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

const DPR_CAP = { high: 1.5, med: 1.25, saver: 1 } as const;
// First sign that a visitor on a touch device is here to look around.
const INTERACTIONS = ['pointerdown', 'touchstart', 'scroll', 'keydown'] as const;
// Average frame above this (ms, over PROBE_FRAMES) means the device cannot keep up.
const SLOW_FRAME = 45;
const PROBE_FRAMES = 50;

const canUseWebGl = () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
};

interface CutawayStageProps {
  /** Text of every step; plain HTML, so it is readable before (and without) the 3D. */
  steps: Record<StepId, ReactNode>;
  /** App screens, one per step after the hero. A stable array: a new one restarts the scene. */
  screens: readonly string[];
  /** Sits at the top of the section and scrolls away with it. */
  header?: ReactNode;
}

/**
 * The scroll story of a mobile app case: a sticky stage where the phone opens into the main
 * screens of the app, one after another.
 *
 * Rendered stills, one per step, are shown first. The 3D scene is loaded after the page is
 * idle (on touch devices, after the first interaction) and fades in over them; the stills
 * stay for the "saver" tier, reduced motion, missing or software WebGL, a lost context, a
 * failed download, or a device that turns out too slow.
 */
export default function CutawayStage({ steps, screens, header }: CutawayStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CutawayScene | null>(null);
  const progressRef = useRef(0);
  const [step, setStep] = useState<StepId | null>('hero');
  const [poster, setPoster] = useState<StepId>('hero');
  const [live, setLive] = useState(false);
  const { theme, perfTier } = useThemeAudio();
  const themeRef = useRef(theme);
  // The server snapshot assumes reduced motion: 3D only starts once the client knows better.
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCE).matches, () => true);

  useEffect(() => {
    themeRef.current = theme;
    sceneRef.current?.setAccent(themeRgb(theme));
  }, [theme]);

  // Scroll -> progress. React state changes only when a step or poster changes.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const update = () => {
      const { top, height } = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -top / (height - window.innerHeight)));
      progressRef.current = p;
      sceneRef.current?.setProgress(p);
      setStep(stepAt(p));
      setPoster(posterAt(p));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const host = hostRef.current;
    if (!stage || !host || reduced || perfTier === 'saver') return;

    let disposed = false;
    let cleanup = () => {};
    // A fresh canvas per run: a disposed WebGL context cannot be reused.
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 h-full w-full';

    const stop = () => {
      if (disposed) return;
      disposed = true;
      cleanup();
      canvas.remove();
      sceneRef.current = null;
      setLive(false);
    };

    const start = async () => {
      // Checked here, not on mount: creating a context blocks the main thread for a while.
      if (disposed || !canUseWebGl()) return;
      try {
        const { createCutawayScene } = await import('./cutawayScene');
        if (disposed) return;
        const scene = await createCutawayScene(canvas, { accent: themeRgb(themeRef.current), screens });
        if (disposed) {
          scene.dispose();
          return;
        }
        let dpr = Math.min(window.devicePixelRatio, DPR_CAP[perfTier]);
        const resize = () => scene.resize(stage.clientWidth, stage.clientHeight, dpr);
        const observer = new ResizeObserver(resize);
        observer.observe(stage);
        const onPointer = (e: PointerEvent) => {
          if (e.pointerType === 'mouse') scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        };
        window.addEventListener('pointermove', onPointer, { passive: true });
        canvas.addEventListener('webglcontextlost', stop);

        resize();
        scene.setProgress(progressRef.current);
        host.append(canvas);
        sceneRef.current = scene;

        // Speed probe: first drop the resolution, then give up and keep the posters.
        const isSlow = createSpeedProbe(SLOW_FRAME, PROBE_FRAMES);
        const fps = FPS_BY_TIER[perfTier];
        const stopLoop = startAnimationLoop(
          (dt) => {
            scene.render(dt);
            if (!isSlow(dt)) return;
            if (dpr > 1) {
              dpr = 1;
              resize();
            } else stop();
          },
          { element: stage, fps }
        );
        cleanup = () => {
          stopLoop();
          observer.disconnect();
          window.removeEventListener('pointermove', onPointer);
          canvas.removeEventListener('webglcontextlost', stop);
          scene.dispose();
        };
        setLive(true);
      } catch {
        stop(); // offline, blocked or unsupported: the posters already tell the story
      }
    };

    // After load and idle, so the text and the poster never compete with the 3D download.
    let idle = 0;
    const schedule = () => {
      idle = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 200);
    };
    // Phones wait for the first touch or scroll: until then the poster shows the same frame,
    // and visitors who leave at once do not pay for the model.
    const waitForTouch = window.matchMedia('(pointer: coarse)').matches && window.scrollY === 0;
    const forget = () => INTERACTIONS.forEach((type) => window.removeEventListener(type, onInteraction));
    const onInteraction = () => {
      forget();
      schedule();
    };
    if (waitForTouch) INTERACTIONS.forEach((type) => window.addEventListener(type, onInteraction, { passive: true }));
    else if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });

    return () => {
      forget();
      window.removeEventListener('load', schedule);
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      stop();
    };
  }, [reduced, perfTier, screens]);

  // Keyboard focus on a link of a step that is not on screen brings that step in.
  const reveal = (id: StepId) => {
    const section = sectionRef.current;
    if (!section || id === step) return;
    const [from, to] = STEP_RANGE[id];
    const y = section.offsetTop + ((from + Math.min(to, 1)) / 2) * (section.offsetHeight - window.innerHeight);
    if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true });
    else window.scrollTo(0, y);
  };

  return (
    <section ref={sectionRef} className="relative h-[300svh]" data-stage={live ? 'live' : 'poster'}>
      {header && <div className="absolute inset-x-0 top-0 z-10">{header}</div>}
      <div ref={stageRef} className="sticky top-0 h-svh overflow-clip">
        <div aria-hidden="true" className="case-halo absolute inset-0" />

        <div aria-hidden="true" className={`transition-opacity duration-700 ${live ? 'opacity-0' : 'opacity-100'}`}>
          {STEP_IDS.map((name) => (
            <Image
              key={name}
              src={`/assets/projects/fintrack/cutaway-${name}.webp`}
              alt=""
              width={1100}
              height={1100}
              preload={name === 'hero'}
              loading={name === 'hero' ? undefined : 'lazy'}
              sizes="(min-width: 1024px) 60vw, 100vw"
              className={`absolute left-1/2 top-[30svh] w-[min(120vw,59svh)] max-w-none -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500 landscape:left-[72%] landscape:top-1/2 landscape:w-[min(69vw,100svh)] ${
                poster === name ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
        </div>
        <div ref={hostRef} aria-hidden="true" className={`absolute inset-0 transition-opacity duration-1000 ${live ? 'opacity-100' : 'opacity-0'}`} />

        {/* On phones the text sits over the lower part of the stage: keep it readable. */}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 case-scrim h-[52svh] landscape:hidden" />

        {STEP_IDS.map((id) => (
          <div
            key={id}
            data-step={id}
            data-active={step === id}
            onFocus={() => reveal(id)}
            className={`absolute inset-x-0 bottom-28 transition duration-500 ease-out landscape:bottom-auto landscape:top-1/2 landscape:-translate-y-1/2 ${
              step === id ? 'opacity-100' : 'pointer-events-none translate-y-4 opacity-0 landscape:-translate-y-[calc(50%-1rem)]'
            }`}
          >
            {steps[id]}
          </div>
        ))}
      </div>
    </section>
  );
}
