import { ArrowDown, ArrowLeft, ArrowUpRight } from 'lucide-react';
import CutawayStage from '@/components/scene/CutawayStage';
import { CONTAINER, LABEL } from './layout';
import SoundLink from './SoundLink';
import type { CaseCutawayText, CaseUi, ProjectCase } from './types';

interface CaseCutawayProps {
  project: ProjectCase;
  cutaway: CaseCutawayText;
  ui: CaseUi;
  /** Localized URL of the projects list. */
  allProjectsHref: string;
  /** Id of the gallery, so a visitor in a hurry can skip the scroll story. */
  galleryId: string;
}

const BUTTON = 'group inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full px-5 [@media(max-height:500px)]:h-10 [@media(max-height:500px)]:px-4 text-[0.9375rem] font-medium transition-colors';
const TEXT = `${CONTAINER} [&>*]:landscape:max-w-[min(38vw,34rem)]`;
const BODY = 'mt-4 text-pretty text-case-lead text-fg-muted [@media(max-height:760px)_and_(orientation:portrait)]:mt-3 [@media(max-height:760px)_and_(orientation:portrait)]:text-base [@media(max-height:500px)]:mt-2 [@media(max-height:500px)]:text-sm';

/**
 * 1. First screens of a mobile app case, instead of the cover (CaseHero): the phone opens
 * into the main app screens while the page scrolls, one short text per screen, and the
 * project facts close the block. All text is server-rendered.
 */
export default function CaseCutaway({ project: p, cutaway, ui, allProjectsHref, galleryId }: CaseCutawayProps) {
  const screen = ({ title, text }: { title: string; text: string }) => (
    <div className={TEXT}>
      <h2 className="text-balance text-case-display [@media(max-height:500px)]:text-3xl font-semibold text-fg">{title}</h2>
      <p className={BODY}>{text}</p>
    </div>
  );

  return (
    <>
    <CutawayStage
      screens={p.frames.map((frame) => frame.src)}
      header={
        <div className={`${CONTAINER} flex justify-end pt-8`}>
          <SoundLink href={allProjectsHref} className={`group inline-flex min-h-11 items-center gap-2 text-fg-muted transition-colors hover:text-fg ${LABEL}`}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
            {ui.allProjects}
          </SoundLink>
        </div>
      }
      steps={{
        hero: (
          <div className={TEXT}>
            <h1 className="text-balance text-case-display [@media(max-height:500px)]:text-3xl font-semibold text-fg">{p.name}</h1>
            <p className={BODY}>{cutaway.lead}</p>
            <div className="mt-7 flex flex-wrap gap-2 sm:mt-9 sm:gap-3 [@media(max-height:760px)_and_(orientation:portrait)]:mt-5 [@media(max-height:500px)]:mt-4">
              {p.links.code && (
                <SoundLink external href={p.links.code} className={`${BUTTON} bg-fg text-canvas hover:bg-white`}>
                  {ui.code}
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </SoundLink>
              )}
              <a href={`#${galleryId}`} className={`${BUTTON} border border-rule-strong text-fg hover:border-fg`}>
                {ui.gallery}
                <ArrowDown aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5" />
              </a>
            </div>
          </div>
        ),
        budget: screen(cutaway.budget),
        analytics: screen(cutaway.analytics),
        export: screen(cutaway.export),
        assistant: screen(cutaway.assistant),
      }}
    />
      <dl className={`${CONTAINER} grid grid-cols-2 gap-x-6 gap-y-8 pt-10 lg:grid-cols-4`}>
        {p.meta.map((fact) => (
          <div key={fact.label} className="min-w-0 border-t border-rule-strong pt-4">
            <dt className={`text-fg-subtle ${LABEL}`}>{fact.label}</dt>
            <dd className="mt-1 text-pretty text-case-body text-fg">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
