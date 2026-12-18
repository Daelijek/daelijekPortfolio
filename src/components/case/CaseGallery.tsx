'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FocusEvent, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useThemeAudio } from '@/context/ThemeAudioContext';
import CaseLightbox from './CaseLightbox';
import CaseMedia from './CaseMedia';
import { CONTAINER, LABEL, pad2 } from './layout';
import type { CaseDevice, CaseFrame, CaseUi } from './types';

interface CaseGalleryProps {
  frames: CaseFrame[];
  device: CaseDevice;
  ui: CaseUi;
}

// Frame width per device. The track pads both ends by half of the remaining width, so a
// frame at either end can still be centred (only seen before the loop takes over).
const TRACK = {
  screen: '[--frame-w:84vw] sm:[--frame-w:74vw] lg:[--frame-w:min(66vw,1040px)]',
  phone: '[--frame-w:62vw] xs:[--frame-w:240px] sm:[--frame-w:270px] lg:[--frame-w:290px]',
} as const;

const SIZES = {
  screen: '(min-width: 1024px) 1040px, 84vw',
  phone: '(min-width: 640px) 290px, 62vw',
} as const;

// Infinite loop: the frames are rendered as three identical sets and the stage lives in
// the middle one. Once scrolling settles in an outer set, the position jumps by one set
// width to the same frame in the middle set; the content is identical, so it is invisible.
const COPIES = 3;
// A set is the frame list repeated until it holds at least this many slides, so a short
// gallery still fills the screen with neighbours on both sides.
const MIN_SET = 6;
// Scroll must be idle this long before the loop jump (covers snapping and momentum).
const SETTLE_MS = 150;

const subscribeVisibility = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};

// Read directly rather than via framer's useReducedMotion, which is null during SSR: the
// server HTML would carry the autoplay class and hydration does not correct attributes.
// The server snapshot assumes reduced motion, so autoplay only starts once the client knows.
const REDUCE = '(prefers-reduced-motion: reduce)';
const subscribeReducedMotion = (onChange: () => void) => {
  const query = window.matchMedia(REDUCE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/**
 * The visual centre of the case study: an endless native scroll-snap stage with the active
 * frame centred and its neighbours dimmed, a caption and counter that follow it, arrows, a
 * segmented progress bar and a full-size preview. Native scrolling means touch, trackpad
 * and keyboard work without a JS animation loop.
 *
 * Autoplay: the active progress segment fills (CSS animation, `animate-case-progress`)
 * and its `animationend` brings in the next frame. It pauses while the pointer is over the
 * gallery, a control has keyboard focus, a finger is on the track, the preview is open, the
 * gallery is off-screen or the tab is hidden. Off for reduced motion.
 *
 * `active` is a slide index (across all copies); `active % frames.length` is the frame.
 */
export default function CaseGallery({ frames, device, ui }: CaseGalleryProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const [preview, setPreview] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const [inView, setInView] = useState(false);
  const pageVisible = useSyncExternalStore(subscribeVisibility, () => !document.hidden, () => true);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCE).matches, () => true);
  const { playHover, playClick } = useThemeAudio();

  const count = frames.length;
  const single = count === 1;
  const setLength = single ? 1 : count * Math.ceil(MIN_SET / count);
  const slideCount = single ? 1 : setLength * COPIES;
  const slides = useMemo(
    () =>
      Array.from({ length: slideCount }, (_, i) => ({
        frame: frames[i % count],
        // Only the first run of frames in the middle set is exposed to assistive tech and Tab.
        clone: !single && (i < setLength || i >= setLength + count),
      })),
    [frames, count, single, setLength, slideCount]
  );
  const current = active % count;
  const frame = frames[current];

  const slideEls = () => trackRef.current?.querySelectorAll<HTMLElement>('[data-frame]') ?? [];
  const centreOf = (track: HTMLElement, el: HTMLElement) => el.offsetLeft + el.offsetWidth / 2 - track.clientWidth / 2;

  // Instant, invisible move to another slide (same frame in another set): transitions are
  // suppressed for a frame so the newly active copy does not fade in. Outside React's
  // lifecycle the state is flushed synchronously so the class change lands in the same paint.
  const jumpTo = useCallback((index: number, inLifecycle = false) => {
    const track = trackRef.current;
    const target = track?.querySelectorAll<HTMLElement>('[data-frame]')[index];
    if (!track || !target) return;
    track.classList.add('case-jump');
    track.scrollLeft = target.offsetLeft + target.offsetWidth / 2 - track.clientWidth / 2;
    activeRef.current = index;
    if (inLifecycle) setActive(index);
    else flushSync(() => setActive(index));
    requestAnimationFrame(() => requestAnimationFrame(() => track.classList.remove('case-jump')));
  }, []);

  // Start in the middle set so there are neighbours on both sides from the first paint.
  useLayoutEffect(() => {
    // The scroll position can only be set once the track is laid out, and the active slide
    // must change in the same paint, so this one setState belongs in a layout effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!single) jumpTo(setLength, true);
  }, [single, setLength, jumpTo]);

  // Track the slide nearest the centre; when scrolling settles in an outer set, loop back.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || single) return;
    let raf = 0;
    let settleTimer = 0;
    let finger = false;

    const nearest = () => {
      const centre = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestDistance = Infinity;
      track.querySelectorAll<HTMLElement>('[data-frame]').forEach((el, i) => {
        const distance = Math.abs(el.offsetLeft + el.offsetWidth / 2 - centre);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      return best;
    };
    const update = () => {
      raf = 0;
      activeRef.current = nearest();
      setActive(activeRef.current);
    };
    const settle = () => {
      if (finger) return; // touchend schedules it again
      const index = nearest();
      if (index < setLength) jumpTo(index + setLength);
      else if (index >= setLength * 2) jumpTo(index - setLength);
    };
    const scheduleSettle = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, SETTLE_MS);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
      scheduleSettle();
    };
    const onTouchStart = () => {
      finger = true;
      setTouching(true);
    };
    const onTouchEnd = () => {
      finger = false;
      setTouching(false);
      scheduleSettle();
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('touchstart', onTouchStart, { passive: true });
    track.addEventListener('touchend', onTouchEnd, { passive: true });
    track.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      track.removeEventListener('scroll', onScroll);
      track.removeEventListener('touchstart', onTouchStart);
      track.removeEventListener('touchend', onTouchEnd);
      track.removeEventListener('touchcancel', onTouchEnd);
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
    };
  }, [single, setLength, jumpTo]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || single) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    io.observe(section);
    return () => io.disconnect();
  }, [single]);

  const goTo = (index: number) => {
    const track = trackRef.current;
    const target = slideEls()[Math.max(0, Math.min(slideCount - 1, index))];
    if (!track || !target) return;
    track.scrollTo({ left: centreOf(track, target), behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  // Go to a frame by the shortest way round from the current slide.
  const goToFrame = (frameIndex: number) => {
    const from = activeRef.current;
    const forward = (frameIndex - (from % count) + count) % count;
    goTo(from + (forward <= count - forward ? forward : forward - count));
  };

  const autoplay = !single && !reducedMotion;
  const paused = hovered || focused || touching || !inView || !pageVisible || preview !== null;
  const advance = () => goTo(activeRef.current + 1);

  // Pause only for keyboard focus: a mouse click on an arrow must not stop autoplay for good.
  const onSectionFocus = (e: FocusEvent) => setFocused(e.target instanceof HTMLElement && e.target.matches(':focus-visible'));
  const onSectionBlur = (e: FocusEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  const step = (delta: number) => {
    playClick();
    goTo(activeRef.current + delta);
  };

  const onTrackKeyDown = (e: KeyboardEvent) => {
    if (single) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    }
  };

  // A neighbour is brought to the centre first; the centred frame opens full size.
  const onSlideClick = (index: number) => {
    playClick();
    if (index === active || single) setPreview(index % count);
    else goTo(index);
  };

  // Keep the stage in sync with frames browsed inside the preview.
  const onPreviewChange = (frameIndex: number) => {
    setPreview(frameIndex);
    goToFrame(frameIndex);
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="case-gallery"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={onSectionFocus}
      onBlur={onSectionBlur}
      className="pb-section"
    >
      <div className={`${CONTAINER} mb-10 grid grid-cols-1 gap-x-10 gap-y-3 lg:grid-cols-12`}>
        <h2 id="case-gallery" className={`text-fg-subtle lg:col-span-3 ${LABEL}`}>
          {ui.gallery}
        </h2>
        {!single && <p className="text-sm text-fg-subtle lg:col-span-9">{ui.galleryHint}</p>}
      </div>

      <div
        ref={trackRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={ui.gallery}
        tabIndex={single ? -1 : 0}
        onKeyDown={onTrackKeyDown}
        className={`no-scrollbar relative flex snap-x snap-mandatory items-center gap-4 overflow-x-auto px-[calc((100%-var(--frame-w))/2)] outline-none sm:gap-6 [&.case-jump_*]:!transition-none ${TRACK[device]}`}
      >
        {slides.map(({ frame: f, clone }, i) => {
          const isActive = i === active;
          // Copies share the URL, so eager slides near each set boundary cost one request each.
          const position = i % setLength;
          const eager = position <= 2 || position >= setLength - 2;
          return (
            <button
              key={i}
              type="button"
              data-frame
              onClick={() => onSlideClick(i)}
              onMouseEnter={playHover}
              aria-label={`${ui.openFrame}: ${f.title}`}
              aria-current={isActive ? 'true' : undefined}
              aria-hidden={clone || undefined}
              tabIndex={clone ? -1 : undefined}
              className={`w-[var(--frame-w)] shrink-0 snap-center text-left transition-opacity duration-500 ${
                isActive ? 'cursor-zoom-in opacity-100' : 'cursor-pointer opacity-40 hover:opacity-70'
              }`}
            >
              {device === 'phone' ? (
                <div className="rounded-[2rem] border border-rule-strong bg-black p-1.5">
                  <div className="relative aspect-[9/19.5] overflow-hidden rounded-[1.6rem] bg-canvas">
                    <CaseMedia frame={f} sizes={SIZES.phone} eager={eager} playing={isActive && inView && !reducedMotion} className="object-cover object-top" />
                  </div>
                </div>
              ) : (
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-rule bg-canvas">
                  <CaseMedia
                    frame={f}
                    sizes={SIZES.screen}
                    eager={eager}
                    playing={isActive && inView && !reducedMotion}
                    className={f.fullPage ? 'object-cover object-top' : 'object-contain'}
                  />
                  {f.fullPage && <span className={`absolute right-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-fg-muted ${LABEL}`}>{ui.fullPage}</span>}
                </div>
              )}
              {/* One line under every frame: what is on screen. A lone cover is already named by the title. */}
              {!single && (
                <span className="mt-4 flex min-w-0 items-baseline gap-3">
                  <span className={`shrink-0 text-accent ${LABEL}`}>{pad2((i % count) + 1)}</span>
                  <span className="truncate text-sm text-fg-muted">{f.title}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* A lone cover needs no counter, caption or controls. */}
      {!single && (
        <div className={`${CONTAINER} mt-10 grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-12`}>
          <p className={`text-fg-subtle lg:col-span-3 ${LABEL}`}>
            <span className="text-accent">{pad2(current + 1)}</span> / {pad2(count)}
          </p>

          {/* The title is already under the frame; announce it here with the longer caption. */}
          <div aria-live="polite" className="min-w-0 lg:col-span-6">
            <p className="sr-only">{frame.title}</p>
            {frame.caption && <p className="text-case-body text-fg-muted">{frame.caption}</p>}
          </div>

          <div className="flex gap-3 lg:col-span-3 lg:justify-end">
            {[
              { delta: -1, label: ui.previousFrame, Icon: ArrowLeft },
              { delta: 1, label: ui.nextFrame, Icon: ArrowRight },
            ].map(({ delta, label, Icon }) => (
              <button
                key={delta}
                type="button"
                onClick={() => step(delta)}
                onMouseEnter={playHover}
                aria-label={label}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-rule-strong text-fg transition-colors hover:border-fg"
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
              </button>
            ))}
          </div>

          {/* Segmented progress: one hairline per frame. The active one fills in the accent
              colour over the autoplay interval; its animationend advances the stage. */}
          <div className="flex gap-1.5 lg:col-span-9 lg:col-start-4">
            {frames.map((f, i) => (
              <button key={f.id} type="button" tabIndex={-1} onClick={() => goToFrame(i)} aria-label={`${pad2(i + 1)} — ${f.title}`} className="group flex h-6 flex-1 items-center">
                <span className={`relative h-px w-full overflow-hidden transition-colors duration-300 ${i < current ? 'bg-fg-subtle' : 'bg-rule-strong group-hover:bg-fg-subtle'}`}>
                  {i === current && (
                    <span
                      onAnimationEnd={advance}
                      style={autoplay ? { animationPlayState: paused ? 'paused' : 'running' } : undefined}
                      className={`absolute inset-0 origin-left bg-accent ${autoplay ? 'animate-case-progress' : ''}`}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <CaseLightbox frames={frames} device={device} index={preview} onChange={onPreviewChange} onClose={() => setPreview(null)} ui={ui} />
    </section>
  );
}
