// Shared layout classes of the case-study template. Every block aligns to this container
// and to the 12-column grid inside it (3 columns of labels + 9 columns of content on lg).
export const CONTAINER = 'mx-auto w-full max-w-[1400px] px-5 sm:px-8 lg:px-12';

/** Mono label: section names, metadata keys, counters. */
export const LABEL = 'font-mono text-case-label uppercase';

/** "2" -> "02" (frame counters). */
export const pad2 = (n: number) => String(n).padStart(2, '0');
