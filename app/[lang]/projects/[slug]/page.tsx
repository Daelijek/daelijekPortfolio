import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CaseBackdrop from '@/components/case/CaseBackdrop';
import CaseContext from '@/components/case/CaseContext';
import CaseDetail from '@/components/case/CaseDetail';
import CaseGallery from '@/components/case/CaseGallery';
import CaseHero from '@/components/case/CaseHero';
import CaseNext from '@/components/case/CaseNext';
import CaseResults from '@/components/case/CaseResults';
import CaseRole from '@/components/case/CaseRole';
import { CONTAINER } from '@/components/case/layout';
import { toNextTeaser, toProjectCase } from '@/components/case/toProjectCase';
import { getCaseStudy, getCaseStudySlugs, getDictionary } from '@/content';
import { localizePath } from '@/i18n/config';
import { resolveLocale } from '@/i18n/params';
import { pageMetadata, projectOgImage } from '@/lib/site';

interface CaseStudyParams {
  params: Promise<{ lang: string; slug: string }>;
}

// Only featured projects have case studies; archive repositories link to GitHub directly.
// Legacy aliases (e.g. /projects/role-sieve) are permanent redirects in next.config.mjs.
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getCaseStudySlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: CaseStudyParams): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const project = await getCaseStudy(locale, slug);
  if (!project) return {};
  const { meta } = await getDictionary(locale);

  return pageMetadata({
    locale,
    path: `/projects/${project.slug}`,
    title: `${project.title} | ${meta.caseStudy} // Dias Yermek`,
    description: project.tagline || project.description,
    image: projectOgImage(project.slug, project.title),
    type: 'article',
    keywords: [project.title, ...project.tags, 'Dias Yermek', 'Case Study'],
  });
}

/**
 * Case-study template. Server-rendered top to bottom; only the gallery (scroll stage +
 * preview dialog), the next-case block (cursor preview), section reveals and link sounds
 * hydrate on the client. The live background is the site-wide particle field (calm mode).
 * Order: 1 hero -> 2 gallery -> 3 context -> 4 role & stack -> 5 detail? -> 6 results? -> 7 next.
 */
export default async function CaseStudyPage({ params }: CaseStudyParams) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const { projects } = await getDictionary(locale);
  const ui = projects.detailUi;
  const featured = projects.featured;

  const position = featured.findIndex((p) => p.slug === slug);
  if (position === -1) notFound();
  const project = toProjectCase(featured[position], ui, featured.length);
  const next = toNextTeaser(toProjectCase(featured[(position + 1) % featured.length], ui, featured.length));

  // Section numbers follow the sections that actually render for this project.
  // Each component also returns null on its own when its data is empty.
  const sections = [
    { key: 'context', show: Boolean(project.context.problem || project.context.solution) },
    { key: 'role', show: Boolean(project.role.body || project.role.stack.length) },
    { key: 'detail', show: Boolean(project.detail) },
    { key: 'results', show: Boolean(project.results?.length) },
  ].filter((s) => s.show);
  const numberOf = (key: string) => String(sections.findIndex((s) => s.key === key) + 1).padStart(2, '0');

  return (
    <article className="relative isolate z-10 min-h-screen overflow-x-clip font-sans text-fg selection:bg-[var(--accent-color)] selection:text-[#040608]">
      <CaseBackdrop />

      <div className={CONTAINER}>
        <CaseHero project={project} ui={ui} allProjectsHref={localizePath('/projects', locale)} />
      </div>

      <CaseGallery frames={project.frames} device={project.device} ui={ui} />

      <div className={CONTAINER}>
        <CaseContext project={project} ui={ui} index={numberOf('context')} />
        <CaseRole project={project} ui={ui} index={numberOf('role')} />
        <CaseDetail detail={project.detail} ui={ui} index={numberOf('detail')} />
        <CaseResults results={project.results} ui={ui} index={numberOf('results')} />
      </div>

      <CaseNext next={next} href={localizePath(`/projects/${next.slug}`, locale)} ui={ui} />
    </article>
  );
}
