import { describe, expect, it } from 'vitest';
import en from '../../src/content/locales/en';
import ru from '../../src/content/locales/ru';
import kk from '../../src/content/locales/kk';
import { deviceOf, mediaOf, splitTitle, statusLabel, toNextTeaser, toProjectCase } from '../../src/components/case/toProjectCase';

const locales = { en, ru, kk } as const;

describe('splitTitle', () => {
  it('splits the product name from the descriptor at the em dash', () => {
    expect(splitTitle('FinTrack — Personal Finance Management')).toEqual({ name: 'FinTrack', descriptor: 'Personal Finance Management' });
  });

  it('keeps titles without a dash whole', () => {
    expect(splitTitle('OpenGov.kz Platform')).toEqual({ name: 'OpenGov.kz Platform', descriptor: undefined });
  });
});

describe('toProjectCase', () => {
  for (const [lang, dict] of Object.entries(locales)) {
    const { featured, detailUi } = dict.projects;

    it.each(featured.map((p) => [p.slug, p] as const))(`${lang}: %s maps to a complete case`, (_slug, project) => {
      const c = toProjectCase(project, detailUi, featured.length);

      expect(c.name.length).toBeGreaterThan(0);
      expect(c.total).toBe(featured.length);
      // Every case has something to show in the gallery (the cover at minimum).
      expect(c.frames.length).toBeGreaterThan(0);
      expect(c.frames.every((f) => f.src.startsWith('/') && f.title)).toBe(true);
      // No empty facts reach the page; optional blocks are either absent or non-empty.
      for (const fact of [...c.meta, ...(c.results ?? [])]) expect(fact.value.trim()).not.toBe('');
      if (c.results) expect(c.results.length).toBeGreaterThan(0);
      // Hero metadata follows the template: role, period, platform, status (whichever exist).
      const order = [detailUi.role, detailUi.period, detailUi.platform, detailUi.status];
      expect(c.meta.map((f) => f.label)).toEqual(order.filter((label) => c.meta.some((f) => f.label === label)));
      // Every status code has a translation (no humanized fallback).
      if (project.status) expect(Object.keys(detailUi.statuses)).toContain(project.status);
      // The story has a problem or a solution, and every feature is complete.
      expect(c.context.problem ?? c.context.solution).toBeTruthy();
      expect(c.features.length).toBeGreaterThan(0);
      // Projects with a gallery illustrate every feature with one of its frames.
      if (project.gallery) expect(c.features.every((f) => f.shot && c.frames.includes(f.shot))).toBe(true);
      expect(c.tint).toMatch(/^#[0-9A-F]{6}$/i);
      // Every technology group has a translated label (no humanized fallback key).
      const translated = Object.values(detailUi.stackGroups);
      for (const group of c.role.stack) expect(translated).toContain(group.label);
      // Private repositories never expose a code link.
      if (project.isPrivate) expect(c.links.code).toBeUndefined();
    });
  }

  it('falls back to the cover when a project has no gallery', () => {
    const project = en.projects.featured.find((p) => !p.gallery);
    expect(project).toBeDefined();
    const c = toProjectCase(project!, en.projects.detailUi, en.projects.featured.length);
    expect(c.frames).toEqual([{ id: 'cover', src: project!.image, media: 'image', title: project!.title }]);
  });

  it('frames mobile apps as phones and web products as screens', () => {
    const bySlug = Object.fromEntries(en.projects.featured.map((p) => [p.slug, deviceOf(p)]));
    expect(bySlug['finance-management-app']).toBe('phone');
    expect(bySlug.rolesieve).toBe('screen');
    expect(bySlug['opengov-kz']).toBe('screen');
  });

  it('sends only teaser fields for the next case', () => {
    const c = toProjectCase(en.projects.featured[1], en.projects.detailUi, en.projects.featured.length);
    expect(Object.keys(toNextTeaser(c)).sort()).toEqual(['cover', 'index', 'name', 'slug', 'summary', 'total']);
  });

  it('uses the descriptor as the teaser line, or the tagline for titles without one', () => {
    const ui = en.projects.detailUi;
    const total = en.projects.featured.length;
    const withDash = toProjectCase(en.projects.featured.find((p) => p.title.includes(' — '))!, ui, total);
    expect(toNextTeaser(withDash).summary).toBe(withDash.descriptor);
    const plain = toProjectCase(en.projects.featured.find((p) => !p.title.includes(' — '))!, ui, total);
    expect(toNextTeaser(plain).summary).toBe(plain.tagline);
  });

  it('drops the optional blocks when their data is empty', () => {
    const base = en.projects.featured[1];
    const bare: typeof base = {
      ...base,
      walkthrough: { ...base.walkthrough, architecture: { title: '', desc: '', highlights: [] }, impact: { metrics: [] } },
    };
    const c = toProjectCase(bare, en.projects.detailUi, 1);
    expect(c.detail).toBeUndefined();
    expect(c.results).toBeUndefined();
  });
});

describe('statusLabel / mediaOf', () => {
  it('translates known status codes and humanizes unknown ones', () => {
    const ui = ru.projects.detailUi;
    expect(statusLabel('PRODUCTION', ui)).toBe(ui.statuses.PRODUCTION);
    expect(statusLabel('BETA_TESTING', ui)).toBe('Beta testing');
    expect(statusLabel(null, ui)).toBeUndefined();
  });

  it('detects video frames by extension', () => {
    expect(mediaOf('/a/demo.mp4')).toBe('video');
    expect(mediaOf('/a/demo.webm')).toBe('video');
    expect(mediaOf('/a/shot.webp')).toBe('image');
    expect(mediaOf('/a/loop.gif')).toBe('image');
  });
});
