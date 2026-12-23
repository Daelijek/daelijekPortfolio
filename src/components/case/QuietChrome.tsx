'use client';

import { useEffect } from 'react';

// Scroll distance (px) in one direction before the buttons react, so they do not flicker.
const TURN = 24;

/**
 * Fades out the floating site buttons (menu, settings, terminal) while the visitor scrolls
 * down a case, so they do not cover captions and cards; scrolling up brings them back.
 * The look is in globals.css (`html[data-quiet]`), which also keeps an open or
 * keyboard-focused button visible.
 */
export default function QuietChrome() {
  useEffect(() => {
    const root = document.documentElement;
    let turn = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const quiet = 'quiet' in root.dataset;
      // Keep `turn` at the furthest point of the current direction.
      if (quiet ? y > turn : y < turn) turn = y;
      if (y < 80 || (quiet && y < turn - TURN)) {
        delete root.dataset.quiet;
        turn = y;
      } else if (!quiet && y > turn + TURN) {
        root.dataset.quiet = '';
        turn = y;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      delete root.dataset.quiet;
    };
  }, []);
  return null;
}
