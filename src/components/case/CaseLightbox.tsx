'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import CaseMedia from './CaseMedia';
import { LABEL, pad2 } from './layout';
import type { CaseDevice, CaseFrame, CaseUi } from './types';

interface CaseLightboxProps {
  frames: CaseFrame[];
  device: CaseDevice;
  /** Index of the frame shown, or null when closed. */
  index: number | null;
  onChange: (index: number) => void;
  onClose: () => void;
  ui: CaseUi;
}

const noopSubscribe = () => () => {};

/**
 * Full-size preview (modal dialog): Escape closes, arrow keys browse, focus is trapped
 * and returned to the frame that opened it. Page scrolling is paused while it is open.
 * Rendered into <body> so it sits above the fixed site chrome (brand, menu, terminal button)
 * instead of inside the article's stacking context.
 */
export default function CaseLightbox({ frames, device, index, onChange, onClose, ui }: CaseLightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const open = index !== null;
  const trapFocus = useDialogFocus(open, dialogRef);
  const frame = open ? frames[index] : null;
  const count = frames.length;
  // document.body only exists in the browser; the dialog is never open during SSR anyway.
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);

  useEffect(() => {
    if (index === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // Wraps around, like the gallery stage.
      else if (e.key === 'ArrowRight' && count > 1) onChange((index + 1) % count);
      else if (e.key === 'ArrowLeft' && count > 1) onChange((index - 1 + count) % count);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [index, count, onChange, onClose]);

  // Pause smooth scrolling and native page scroll behind the dialog.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    window.__lenis?.stop();
    return () => {
      html.style.overflow = previousOverflow;
      window.__lenis?.start();
    };
  }, [open]);

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {frame && index !== null && (
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={frame.title}
          onKeyDown={trapFocus}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed inset-0 z-[90] flex flex-col bg-[#030405]"
        >
          <div className={`flex items-center justify-between gap-6 px-5 py-4 sm:px-8 ${LABEL}`}>
            <button
              type="button"
              onClick={onClose}
              aria-label={ui.closePreview}
              className="order-last flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-rule-strong text-fg transition-colors hover:border-fg"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
            <span className="text-fg-subtle">
              <span className="text-accent">{pad2(index + 1)}</span> / {pad2(count)}
              <span className="ml-3 hidden normal-case tracking-normal text-fg-muted sm:inline">{frame.title}</span>
            </span>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20" onClick={onClose}>
            {frame.fullPage ? (
              <div
                data-lenis-prevent
                className="h-full w-full max-w-[1440px] overflow-y-auto rounded-lg border border-rule"
                onClick={(e) => e.stopPropagation()}
              >
                <Image src={frame.src} alt={frame.title} width={1440} height={4000} sizes="(min-width: 1440px) 1440px, 100vw" className="block h-auto w-full" />
              </div>
            ) : (
              <div
                className={`relative h-full ${device === 'phone' ? 'aspect-[9/19.5] max-w-full' : 'w-full max-w-[1600px]'}`}
                onClick={(e) => e.stopPropagation()}
              >
                <CaseMedia
                  frame={frame}
                  eager
                  playing
                  sizes={device === 'phone' ? '480px' : '(min-width: 1600px) 1600px, 100vw'}
                  className={device === 'phone' ? 'rounded-[1.6rem] object-cover object-top' : 'object-contain'}
                />
              </div>
            )}

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange((index - 1 + count) % count);
                  }}
                  aria-label={ui.previousFrame}
                  className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-rule-strong bg-black/50 text-fg transition-colors hover:border-fg sm:h-12 sm:w-12"
                >
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange((index + 1) % count);
                  }}
                  aria-label={ui.nextFrame}
                  className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-rule-strong bg-black/50 text-fg transition-colors hover:border-fg sm:h-12 sm:w-12"
                >
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          <div className="mx-auto w-full max-w-3xl px-5 py-5 text-center sm:py-6">
            <p className="font-medium text-fg">{frame.title}</p>
            {frame.caption && <p className="mt-1 text-sm text-fg-muted">{frame.caption}</p>}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
