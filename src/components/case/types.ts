import type { Dictionary } from '@/content/types';

// View model of a case-study page. Every project is rendered from this one shape, so the
// template never branches on a slug: a new project only has to fill these fields.
// All strings are already localized. Empty strings/lists and absent optional blocks are
// simply not rendered (and do not take a section number).
//
// Page order: 1 hero -> 2 gallery -> 3 context -> 4 role & stack -> 5 detail? -> 6 results? -> 7 next.

/** How gallery frames are framed: tall phone screens or wide desktop/web screens. */
export type CaseDevice = 'phone' | 'screen';

/** Images (incl. animated GIF/WebP) or short muted, looping videos. */
export type CaseMedia = 'image' | 'video';

/** One frame of the gallery. */
export interface CaseFrame {
  id: string;
  src: string;
  media: CaseMedia;
  /** Still shown before a video plays. */
  poster?: string;
  /** One line under the frame: what is on screen. */
  title: string;
  /** Longer description of the active frame, under the stage. */
  caption?: string;
  /** A full-length page capture: cropped to the top in the slider, scrollable in the preview. */
  fullPage?: boolean;
}

/** Label/value pair (hero metadata, result figures). */
export interface CaseFact {
  label: string;
  value: string;
}

export interface CaseStackGroup {
  /** Where the technologies were used, e.g. "Backend". */
  label: string;
  items: string[];
}

export interface CaseSwatch {
  name: string;
  hex: string;
}

/** Block 5: an architecture choice or a real technical problem and how it was solved. */
export interface CaseDetail {
  title?: string;
  body?: string;
  points: string[];
  /** Short facts verifiable in the repository (see notes.ts). */
  notes: string[];
}

export interface ProjectCase {
  slug: string;
  /** Position among case studies, e.g. "02", and their total count. */
  index: string;
  total: number;

  // 1. Hero
  /** Product name, and the descriptor after an em dash in the source title, if any. */
  name: string;
  descriptor?: string;
  /** Full title (alt text, next-case teaser). */
  title: string;
  /** The one-line essence under the name. */
  tagline: string;
  category: string;
  cover: string;
  links: { live?: string; code?: string };
  /** Role, period, platform, status — whichever are known. */
  meta: CaseFact[];

  // 2. Gallery
  device: CaseDevice;
  /** Never empty: a project without a gallery gets its cover as the only frame. */
  frames: CaseFrame[];

  // 3. Context: problem -> solution
  context: {
    problem?: string;
    solution?: string;
    /** 3–4 short points of the solution. */
    points: string[];
  };

  // 4. Role & stack
  role: {
    /** What I did personally. */
    body?: string;
    stack: CaseStackGroup[];
    palette: CaseSwatch[];
  };

  /** 5. Interesting detail / challenge — optional. */
  detail?: CaseDetail;

  /** 6. Figures — optional; only real, verifiable facts. */
  results?: CaseFact[];
}

/** 7. Teaser of the following case study (bottom of the page; wraps from last to first). */
export interface NextCaseTeaser {
  slug: string;
  index: string;
  total: number;
  name: string;
  /** The one-line essence shown under the name. */
  summary: string;
  cover: string;
}

/** UI strings of the case-study template (localized, from the dictionary). */
export type CaseUi = Dictionary['projects']['detailUi'];
