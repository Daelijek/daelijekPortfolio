// Shared layout classes of the case-study template. Every block aligns to this container.
export const CONTAINER = 'mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12';

/** Section heading. */
export const HEADING = 'text-balance text-case-title font-semibold text-fg';

/** Small supporting text: metadata keys, counters, captions. */
export const LABEL = 'text-sm tabular-nums';

/** "2" -> "02" (frame counters). */
export const pad2 = (n: number) => String(n).padStart(2, '0');
