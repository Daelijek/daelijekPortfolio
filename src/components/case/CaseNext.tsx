'use client';

import { useState, useSyncExternalStore, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useThemeAudio } from '@/context/ThemeAudioContext';
import { caseFont } from './font';
import { CONTAINER, HEADING, LABEL } from './layout';
import type { CaseUi, NextCaseTeaser } from './types';

// Devices with a real cursor get the floating preview; touch devices see the cover inline.
const FINE_POINTER = '(hover: hover) and (pointer: fine)';
const subscribePointer = (onChange: () => void) => {
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

const PREVIEW_HALF_WIDTH = 144; // w-72
const PREVIEW_HEIGHT = 180; // 16:10 of 288px
const EDGE = 12;
const SPRING = { damping: 28, stiffness: 320, mass: 0.35 };

/**
 * 7. The whole block is one link to the next case study (the last one wraps to the first):
 * heading row, the next project's name at display size with a large arrow, and its one-line
 * essence. With a mouse, a small window with the next project's cover follows
 * the cursor while it is over the block (motion values + spring, no re-render per move);
 * on touch devices the cover is shown inline instead.
 */
export default function CaseNext({ next, href, ui }: { next: NextCaseTeaser; href: string; ui: CaseUi }) {
  const { playHover, playClick } = useThemeAudio();
  const reducedMotion = useReducedMotion();
  const finePointer = useSyncExternalStore(
    subscribePointer,
    () => window.matchMedia(FINE_POINTER).matches,
    () => false
  );
  const [hovered, setHovered] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, SPRING);
  const springY = useSpring(y, SPRING);

  // Keep the preview (which sits above the cursor) inside the viewport.
  const place = (e: PointerEvent, jump = false) => {
    const px = Math.max(PREVIEW_HALF_WIDTH + EDGE, Math.min(window.innerWidth - PREVIEW_HALF_WIDTH - EDGE, e.clientX));
    const py = Math.max(PREVIEW_HEIGHT + EDGE * 2, e.clientY);
    x.set(px);
    y.set(py);
    if (jump) {
      springX.jump(px);
      springY.jump(py);
    }
  };

  const onPointerEnter = (e: PointerEvent) => {
    playHover();
    if (e.pointerType !== 'mouse') return;
    place(e, true);
    setHovered(true);
  };

  return (
    <section aria-labelledby="case-next" className="bg-panel">
      <Link
        href={href}
        aria-labelledby="case-next case-next-name"
        onPointerEnter={onPointerEnter}
        onPointerMove={(e) => e.pointerType === 'mouse' && place(e)}
        onPointerLeave={() => setHovered(false)}
        onClick={() => {
          playClick();
          setHovered(false);
        }}
        className="group block outline-offset-[-2px]"
      >
        <div className={`${CONTAINER} pb-40 pt-section`}>
          <div className="flex items-baseline justify-between gap-6">
            <h2 id="case-next" className={HEADING}>
              {ui.nextCaseStudy}
            </h2>
            <span className={`text-fg-subtle ${LABEL}`}>
              <span className="text-accent">{next.index}</span> / {String(next.total).padStart(2, '0')}
            </span>
          </div>

          {/* Name and arrow share a row; the arrow is the cue that the list wraps around. */}
          <div className="mt-12 flex min-w-0 items-end justify-between gap-6 sm:gap-10">
            <p id="case-next-name" className="min-w-0 text-balance text-case-next font-semibold text-fg transition-colors duration-300 group-hover:text-accent">
              {next.name}
            </p>
            <ArrowRight
              aria-hidden="true"
              strokeWidth={1.25}
              className="mb-[0.1em] h-[clamp(2.5rem,6vw,5.5rem)] w-[clamp(2.5rem,6vw,5.5rem)] shrink-0 text-accent transition-transform duration-500 ease-out group-hover:translate-x-3"
            />
          </div>
          <p className="mt-6 max-w-3xl text-case-lead text-fg-muted">{next.summary}</p>

          <div className="mt-12 max-w-xl [@media(hover:hover)_and_(pointer:fine)]:hidden">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-rule bg-canvas">
              <Image src={next.cover} alt="" fill sizes="(min-width: 640px) 576px, 100vw" className="object-cover object-top" />
            </div>
          </div>
        </div>
      </Link>

      {finePointer &&
        createPortal(
          // Always mounted (hidden) so the cover is already loaded on the first hover.
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={hovered ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reducedMotion ? 1 : 0.85 }}
            transition={hovered ? { type: 'spring', damping: 26, stiffness: 300, mass: 0.4 } : { duration: 0.15 }}
            style={{
              x: reducedMotion ? x : springX,
              y: reducedMotion ? y : springY,
            }}
            className={`pointer-events-none fixed left-0 top-0 z-[100] select-none ${caseFont.className}`}
          >
            <div className="-translate-x-1/2 -translate-y-[calc(100%+1.25rem)]">
              <div className="w-72 overflow-hidden rounded-xl border border-rule-strong bg-canvas p-1 shadow-[0_24px_60px_rgb(0_0_0/0.85),0_0_24px_var(--accent-glow)]">
                <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-black">
                  <Image src={next.cover} alt="" fill sizes="288px" loading="eager" className="object-cover object-top" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className={`absolute inset-x-3 bottom-2.5 flex items-center gap-2 text-fg ${LABEL}`}>
                    <span className="text-accent">{next.index}</span>
                    <span className="truncate">{next.name}</span>
                    <ArrowRight aria-hidden="true" className="ml-auto h-3.5 w-3.5 shrink-0 text-accent" />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>,
          document.body
        )}
    </section>
  );
}
