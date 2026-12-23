import type { Dictionary } from '@/content/types';

// View model of a case-study page. Every project is rendered from this one shape, so the
// template never branches on a slug: a new project only has to fill these fields.
// All strings are already localized. Empty strings/lists and absent optional blocks are
// simply not rendered.
//
// Page order: 1 hero -> 2 gallery -> 3 story -> 4 features -> 5 role & stack -> 6 detail? -> 7 next.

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

export interface CaseFeature {
  title: string;
  body: string;
  /** The gallery frame that shows this feature (see featureShots.ts). */
  shot?: CaseFrame;
}

/** Block 6: an architecture choice or a real technical problem and how it was solved. */
export interface CaseDetail {
  title?: string;
  body?: string;
  points: string[];
}

/** Text of a case that opens with the 3D phone: one step per app screen it opens into. */
export type CaseCutawayText = Record<'budget' | 'analytics' | 'export' | 'assistant', { title: string; text: string }> & {
  lead: string;
  /** Real choices from the code: how it works, and what happens when something goes wrong. */
  decisions: { title: string; body: string; result: string }[];
};

export interface ProjectCase {
  slug: string;
  /** Position among case studies, e.g. "02", and their total count. */
  index: string;
  total: number;
  /** The project's own colour (any CSS colour): tints the plates behind screenshots. */
  tint: string;

  // 1. Hero
  /** Product name, and the descriptor after an em dash in the source title, if any. */
  name: string;
  descriptor?: string;
  /** Full title (alt text, next-case teaser). */
  title: string;
  /** The one-line essence under the name. */
  tagline: string;
  cover: string;
  links: { live?: string; code?: string };
  /** Role, period, platform, status — whichever are known. */
  meta: CaseFact[];

  /** Optional: a 3D phone that opens into the app screens replaces the cover. */
  cutaway?: CaseCutawayText;

  // 2. Gallery
  device: CaseDevice;
  /** Never empty: a project without a gallery gets its cover as the only frame. */
  frames: CaseFrame[];

  // 3. Story: problem -> solution
  context: {
    problem?: string;
    solution?: string;
  };

  // 4. What it does
  features: CaseFeature[];

  // 5. Role & stack
  role: {
    /** What I did personally. */
    body?: string;
    stack: CaseStackGroup[];
  };

  /** 6. Interesting detail / challenge — optional. */
  detail?: CaseDetail;

  /** 6. Figures shown with the detail — optional; only real, verifiable facts. */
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
