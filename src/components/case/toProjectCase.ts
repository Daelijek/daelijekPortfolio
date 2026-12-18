import type { FeaturedProject } from '@/content/types';
import { PROJECT_NOTES } from './notes';
import type { CaseDetail, CaseDevice, CaseFact, CaseFrame, CaseUi, NextCaseTeaser, ProjectCase } from './types';

const nonEmpty = (value: string | null | undefined): value is string => Boolean(value && value.trim());

/** At most this many solution points (the template asks for 3–4). */
const MAX_POINTS = 4;

/** "FinTrack — Personal Finance Management" -> name "FinTrack", descriptor "Personal Finance Management". */
export function splitTitle(title: string): { name: string; descriptor?: string } {
  const [name, ...rest] = title.split(' — ');
  const descriptor = rest.join(' — ').trim();
  return { name: name.trim(), descriptor: descriptor || undefined };
}

/** Mobile apps get phone frames; anything that also targets the web gets screen frames. */
export function deviceOf(project: FeaturedProject): CaseDevice {
  const platform = (project.dossier?.targetPlatform ?? '').toLowerCase();
  const category = project.category.toLowerCase();
  const mobile = /ios|android/.test(platform) || category.includes('mobile');
  const web = platform.includes('web') || category.includes('web');
  return mobile && !web ? 'phone' : 'screen';
}

/** "frontendUI" -> "Frontend UI": fallback for a stack group without a translated label. */
const humanizeKey = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());

/** "LIVE_PRODUCTION" -> "Live production": fallback for a status code without a translation. */
const humanizeCode = (code: string) => code.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** Status code from the dictionary -> localized label. */
export function statusLabel(code: string | null | undefined, ui: CaseUi): string | undefined {
  if (!nonEmpty(code)) return undefined;
  const labels: Record<string, string> = ui.statuses;
  return labels[code] ?? humanizeCode(code);
}

export const mediaOf = (src: string): CaseFrame['media'] => (/\.(mp4|webm|mov)$/i.test(src) ? 'video' : 'image');

/** Builds the case-study view model from a dictionary entry. Runs on the server. */
export function toProjectCase(project: FeaturedProject, ui: CaseUi, total: number): ProjectCase {
  const { name, descriptor } = splitTitle(project.title);
  const { dossier, overview, walkthrough } = project;

  const meta: CaseFact[] = [
    { label: ui.role, value: dossier?.primaryRole },
    { label: ui.period, value: dossier?.entryYear },
    { label: ui.platform, value: dossier?.targetPlatform },
    { label: ui.status, value: statusLabel(project.status, ui) },
  ].filter((fact): fact is CaseFact => nonEmpty(fact.value));

  const gallery: CaseFrame[] = (project.gallery ?? []).map((item) => ({
    id: item.id,
    src: item.image,
    media: mediaOf(item.image),
    title: item.title,
    caption: item.subtitle,
    fullPage: item.image.includes('all-landing-page'),
  }));
  // Projects without a gallery still get one frame: the cover.
  const frames = gallery.length > 0 ? gallery : [{ id: 'cover', src: project.image, media: mediaOf(project.image), title: project.title }];

  // Solution points: the concept highlights, or the feature names when there are none.
  const highlights = walkthrough?.concept?.highlights ?? [];
  const points = (highlights.length > 0 ? highlights : (walkthrough?.features ?? []).map((f) => f.title)).filter(nonEmpty).slice(0, MAX_POINTS);

  const groupLabels: Record<string, string> = ui.stackGroups;
  // Groups differ per project; the inferred union marks absent groups as `undefined`.
  const technologies: Record<string, string[] | undefined> = dossier?.technologies ?? {};

  const architecture = walkthrough?.architecture;
  const detail: CaseDetail = {
    title: architecture?.title,
    body: architecture?.desc,
    points: (architecture?.highlights ?? []).filter(nonEmpty),
    notes: PROJECT_NOTES[project.slug] ?? [],
  };
  const hasDetail = nonEmpty(detail.title) || nonEmpty(detail.body) || detail.points.length > 0 || detail.notes.length > 0;

  const results: CaseFact[] = (walkthrough?.impact?.metrics ?? [])
    .map((m) => ({ label: m.label.replace(/_/g, ' '), value: m.value }))
    .filter((fact) => nonEmpty(fact.label) && nonEmpty(fact.value));

  return {
    slug: project.slug,
    index: project.num,
    total,
    name,
    descriptor,
    title: project.title,
    tagline: project.tagline || project.description,
    category: project.category,
    cover: project.image,
    links: {
      live: project.liveUrl ?? undefined,
      code: project.githubUrl && !project.isPrivate ? project.githubUrl : undefined,
    },
    meta,
    device: deviceOf(project),
    frames,
    context: {
      problem: overview?.challenge || undefined,
      solution: overview?.solution || undefined,
      points,
    },
    role: {
      body: overview?.myRole || undefined,
      stack: Object.entries(technologies).flatMap(([key, items]) => (items && items.length > 0 ? [{ label: groupLabels[key] ?? humanizeKey(key), items }] : [])),
      palette: dossier?.colorPalette ?? [],
    },
    detail: hasDetail ? detail : undefined,
    results: results.length > 0 ? results : undefined,
  };
}

/** Only the fields the footer teaser needs, so the whole next case is not sent to the client. */
export function toNextTeaser(c: ProjectCase): NextCaseTeaser {
  return { slug: c.slug, index: c.index, total: c.total, name: c.name, summary: c.descriptor ?? c.tagline, cover: c.cover };
}
