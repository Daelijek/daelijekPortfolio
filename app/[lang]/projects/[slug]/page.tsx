import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CaseBackdrop from '@/components/case/CaseBackdrop';
import CaseBento from '@/components/case/CaseBento';
import CaseCutaway from '@/components/case/CaseCutaway';
import CaseDecisions from '@/components/case/CaseDecisions';
import CaseDetail from '@/components/case/CaseDetail';
import CaseFeatures from '@/components/case/CaseFeatures';
import CaseGallery from '@/components/case/CaseGallery';
import CaseHero from '@/components/case/CaseHero';
import CaseNext from '@/components/case/CaseNext';
import CaseRole from '@/components/case/CaseRole';
import CaseStory from '@/components/case/CaseStory';
import QuietChrome from '@/components/case/QuietChrome';
import { caseFont } from '@/components/case/font';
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
 * preview dialog), the next-case block (cursor preview) and link sounds hydrate on the client.
 * Order: 1 hero -> 2 gallery -> 3 story -> 4 features -> 5 role & stack -> 6 detail? -> 7 next.
 * With a 3D phone (`cutaway`): 1 phone and facts -> gallery -> features -> decisions -> role & stack -> next.
 * Every block renders nothing when its data is empty.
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

  return (
    <article
      style={{ '--project': project.tint } as CSSProperties}
      className={`case-page ${project.cutaway ? 'case-calm' : ''} relative isolate z-10 min-h-screen overflow-x-clip text-fg selection:bg-[var(--accent-color)] selection:text-[#040608] ${caseFont.className}`}
    >
      <CaseBackdrop />
      <QuietChrome />

      {project.cutaway ? (
        <CaseCutaway project={project} cutaway={project.cutaway} ui={ui} allProjectsHref={localizePath('/projects', locale)} galleryId="screens" />
      ) : (
        <div className={CONTAINER}>
          <CaseHero project={project} ui={ui} allProjectsHref={localizePath('/projects', locale)} />
        </div>
      )}

      {/* A project without screenshots only has its cover, which the hero already shows. */}
      {project.frames.length > 1 && (
        <div id="screens" className={project.cutaway ? 'pt-section' : undefined}>
          <CaseGallery frames={project.frames} device={project.device} ui={ui} />
        </div>
      )}

      <div className={CONTAINER}>
        {project.cutaway ? (
          <div className="pt-section">
            <CaseBento features={project.features} results={project.results} ui={ui} />
            <CaseDecisions decisions={project.cutaway.decisions} ui={ui} />
            <CaseRole project={project} ui={ui} />
          </div>
        ) : (
          <>
            <CaseStory project={project} ui={ui} />
            <CaseFeatures features={project.features} device={project.device} ui={ui} />
            <CaseRole project={project} ui={ui} />
            <CaseDetail detail={project.detail} results={project.results} ui={ui} />
          </>
        )}
      </div>

      <CaseNext next={next} href={localizePath(`/projects/${next.slug}`, locale)} ui={ui} />
    </article>
  );
}
