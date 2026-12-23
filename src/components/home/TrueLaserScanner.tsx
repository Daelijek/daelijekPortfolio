'use client';

import React, { useRef, useEffect } from 'react';
import { useReducedMotion } from 'framer-motion';
import { startAnimationLoop } from '../../lib/animationLoop';

// Phosphor trail of the lit headline: an 80px decay behind the laser and a 3px sharp edge
// ahead of it. The trail is a fixed-size "beam" window with a static mask that is moved
// with transforms only (the GPU composites it), instead of rebuilding a mask-image
// gradient every frame, which forced the glowing headline (two large text-shadows) to be
// repainted 60 times per second.
const BLEED = 60; // px of glow around the headline (matches -inset-[60px] p-[60px])
const TAIL = 80;
const LEAD = 3;
const BEAM_HEIGHT = TAIL + LEAD;
const MASK_DOWN = `linear-gradient(to bottom, transparent 0px, rgba(0,0,0,0.15) ${TAIL - 48}px, rgba(0,0,0,0.6) ${TAIL - 20}px, black ${TAIL - 1}px, black ${TAIL + 1}px, transparent ${BEAM_HEIGHT}px)`;
const MASK_UP = `linear-gradient(to bottom, transparent 0px, black ${LEAD - 1}px, black ${LEAD + 1}px, rgba(0,0,0,0.6) ${LEAD + 20}px, rgba(0,0,0,0.15) ${LEAD + 48}px, transparent ${BEAM_HEIGHT}px)`;

const setMask = (el: HTMLElement, mask: string) => {
  el.style.webkitMaskImage = mask;
  el.style.maskImage = mask;
};

export default function TrueLaserScanner() {
  const containerRef = useRef<HTMLDivElement>(null);
  const laserRef = useRef<HTMLDivElement>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);
  const beamTextRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const laser = laserRef.current;
    const textContainer = textContainerRef.current;
    const beam = beamRef.current;
    const beamText = beamTextRef.current;
    if (!container || !laser || !textContainer || !beam || !beamText) return;

    // Reduced motion: no sweeping laser, the headline is simply fully lit.
    if (reducedMotion) {
      laser.style.display = 'none';
      beam.style.height = '100%';
      setMask(beam, 'none');
      return () => {
        laser.style.display = '';
        beam.style.height = '';
        setMask(beam, MASK_DOWN);
      };
    }

    const startTime = performance.now();
    const duration = 12000; // 12s full loop (6s down, 6s up)

    // Layout is measured on resize and every ~30 frames instead of twice per frame:
    // reading getBoundingClientRect() inside the loop forced a synchronous reflow each frame.
    const layout = { H: 0, textTop: 0, dpr: 1 };
    const measure = () => {
      const containerRect = container.getBoundingClientRect();
      const textRect = textContainer.getBoundingClientRect();
      layout.H = containerRect.height;
      layout.textTop = textRect.top - containerRect.top;
      layout.dpr = window.devicePixelRatio || 1;
    };
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(container);
    resizeObserver.observe(textContainer);

    let frameCount = 0;
    let prevY = 0;
    let wasMovingDown: boolean | null = null;

    const update = (_dt: number, currentTime: number) => {
      // Cheap safety net for position changes ResizeObserver can't see (e.g. entrance transforms).
      if (++frameCount % 30 === 0) measure();

      const elapsed = currentTime - startTime;

      // Smooth Sine Ping-Pong 0 -> H -> 0
      const progress = 0.5 - 0.5 * Math.cos(((elapsed % duration) / duration) * 2 * Math.PI);
      const laserY = progress * layout.H;

      // Determine travel direction
      const isMovingDown = laserY >= prevY;
      prevY = laserY;

      // Move 1px laser line
      laser.style.transform = `translate3d(0, ${laserY}px, 0)`;

      // The trail flips direction twice per loop; only then does the (static) mask change.
      if (isMovingDown !== wasMovingDown) {
        wasMovingDown = isMovingDown;
        setMask(beam, isMovingDown ? MASK_DOWN : MASK_UP);
      }

      // Laser position inside the glow area, then the beam window around it. The lit copy of
      // the headline moves the opposite way so it stays aligned with the muted base text.
      // Snapping to whole device pixels keeps both layers pixel-aligned (no shimmer).
      const offset = laserY - layout.textTop + BLEED;
      const beamTop = Math.round((isMovingDown ? offset - TAIL : offset - LEAD) * layout.dpr) / layout.dpr;
      beam.style.transform = `translate3d(0, ${beamTop}px, 0)`;
      beamText.style.transform = `translate3d(0, ${-beamTop}px, 0)`;
    };

    const stopLoop = startAnimationLoop(update, { element: container });
    return () => {
      stopLoop();
      resizeObserver.disconnect();
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 flex flex-col pointer-events-none select-none font-mono justify-end items-end pb-20 xs:pb-24 sm:pb-26 md:portrait:pb-24 px-4 xs:px-6 sm:px-10 md:portrait:px-10 md:max-xl:landscape:justify-center md:max-xl:landscape:items-start md:max-xl:landscape:pb-0 md:max-xl:landscape:px-8 lg:max-xl:landscape:px-12 xl:justify-center xl:items-start xl:pb-0 xl:px-14 2xl:px-16"
    >
      {/* 1. Thin 1px Laser Line */}
      <div
        ref={laserRef}
        className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--accent-color)] to-transparent pointer-events-none z-20"
        style={{
          boxShadow: '0 0 6px var(--accent-color), 0 0 14px var(--accent-glow)',
          willChange: 'transform',
        }}
      />

      {/* 2. Text Content */}
      <div className="relative z-10 space-y-2.5 xs:space-y-3 sm:space-y-4 xl:space-y-5 max-w-lg text-right md:max-xl:landscape:text-left xl:text-left flex flex-col items-end md:max-xl:landscape:items-start xl:items-start">
        {/* Dual-Layer Text Wrapper */}
        <div ref={textContainerRef} className="relative">
          {/* Base layer: always readable; the laser only adds the glow on top. */}
          <h1
            className="text-3xl xs:text-4xl sm:text-5xl md:portrait:text-5xl md:max-xl:landscape:text-4xl lg:max-xl:landscape:text-5xl xl:text-5xl 2xl:text-7xl font-black uppercase font-display leading-[0.88] tracking-tighter select-none text-right md:max-xl:landscape:text-left xl:text-left"
            style={{ color: 'var(--accent-color)', opacity: 0.6 }}
          >
            <span className="block">CREATIVE</span>
            <span className="block">DEVELOPER</span>
          </h1>

          {/* Top Layer: Glowing Acid Green Text, visible only inside the moving beam window.
              The outer box is the 60px glow bleed around the headline and clips the beam to it. */}
          <div aria-hidden="true" className="absolute -inset-[60px] overflow-hidden pointer-events-none select-none">
            <div
              ref={beamRef}
              className="absolute inset-x-0 top-0 overflow-hidden"
              style={{
                height: BEAM_HEIGHT,
                willChange: 'transform',
                WebkitMaskImage: MASK_DOWN,
                maskImage: MASK_DOWN,
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
              }}
            >
              <div ref={beamTextRef} className="p-[60px]" style={{ willChange: 'transform' }}>
                <div className="text-3xl xs:text-4xl sm:text-5xl md:portrait:text-5xl md:max-xl:landscape:text-4xl lg:max-xl:landscape:text-5xl xl:text-5xl 2xl:text-7xl font-black uppercase font-display leading-[0.88] tracking-tighter text-[var(--accent-color)] text-glow-strong text-right md:max-xl:landscape:text-left xl:text-left">
                  <span className="block">CREATIVE</span>
                  <span className="block">DEVELOPER</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Underline Info Log Tag */}
        <div className="space-y-1 xs:space-y-1.5 pt-1 sm:pt-2 max-w-xs sm:max-w-sm md:max-w-md xl:max-w-sm flex flex-col items-end md:max-xl:landscape:items-start xl:items-start text-right md:max-xl:landscape:text-left xl:text-left">
          <div className="flex items-center gap-1.5 xs:gap-2 text-[10px] xs:text-[10px] sm:text-xs text-[var(--accent-color)] font-bold tracking-widest uppercase">
            <span className="hidden md:max-xl:landscape:block xl:block w-2 h-[1px] bg-[var(--accent-color)]" />
            <span>[ INFO_LOG ]</span>
            <span className="md:max-xl:landscape:hidden xl:hidden w-2 h-[1px] bg-[var(--accent-color)]" />
          </div>
          <p className="text-[10px] xs:text-[11px] sm:text-xs text-white/70 uppercase tracking-wide leading-relaxed font-mono pr-2.5 md:max-xl:landscape:pr-0 md:max-xl:landscape:pl-3 xl:pr-0 xl:pl-3 border-r-2 md:max-xl:landscape:border-r-0 md:max-xl:landscape:border-l xl:border-r-0 xl:border-l border-[var(--accent-color)]/40 max-w-[230px] xs:max-w-[270px] sm:max-w-[340px] md:max-w-[400px] xl:max-w-none">
            SCULPTING TECHNICAL PERFORMANCE INTO IMMERSIVE DIGITAL ART.
          </p>

          {/* Mobile & Tablet Metrics Row (Hidden on desktop XL where TelemetryHUDPod shows it) */}
          <div className="flex xl:hidden items-center justify-end md:max-xl:landscape:justify-start gap-2.5 xs:gap-3 sm:gap-4 pt-1 text-[10px] xs:text-[11px] sm:text-xs font-mono select-none">
            <span className="text-white/80 font-bold">
              <span className="text-[var(--accent-color)] font-black text-xs xs:text-sm sm:text-base">3+</span> YEARS
            </span>
            <span className="text-white/25 font-light">|</span>
            <span className="text-white/80 font-bold">
              <span className="text-[var(--accent-color)] font-black text-xs xs:text-sm sm:text-base">15+</span> PROJECTS
            </span>
            <span className="hidden sm:inline text-white/25 font-light">|</span>
            <span className="hidden sm:inline text-white/80 font-bold">
              <span className="text-[var(--accent-color)] font-black text-xs xs:text-sm sm:text-base">1.5M+</span> PLATFORM USERS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
