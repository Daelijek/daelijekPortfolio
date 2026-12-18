import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { LABEL } from './layout';
import SoundLink from './SoundLink';
import type { CaseUi, ProjectCase } from './types';

interface CaseHeroProps {
  project: ProjectCase;
  ui: CaseUi;
  /** Localized URL of the projects list. */
  allProjectsHref: string;
}

const BUTTON = 'group inline-flex h-12 items-center gap-2.5 rounded-full px-6 text-sm font-medium transition-colors';

/**
 * 1. First screen: back link and position, the project name as the one large element, its
 * one-line essence, the action buttons, and one hairline row of metadata (role, period,
 * platform, status). No entrance animation, so the title paints immediately (LCP).
 */
export default function CaseHero({ project: p, ui, allProjectsHref }: CaseHeroProps) {
  return (
    <header className="pb-16 sm:pb-20">
      {/* The fixed brand stamp sits top-left, so this row is right-aligned (below it on phones). */}
      <div className={`flex items-center gap-6 pt-28 sm:justify-end sm:pt-10 ${LABEL}`}>
        <SoundLink href={allProjectsHref} className="group inline-flex items-center gap-2 text-fg-muted transition-colors hover:text-fg">
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
          {ui.allProjects}
        </SoundLink>
        <span className="text-fg-subtle">
          <span className="text-fg">{p.index}</span> / {String(p.total).padStart(2, '0')}
        </span>
      </div>

      <p className={`mt-14 flex flex-wrap items-center gap-x-3 gap-y-1 text-fg-subtle sm:mt-24 ${LABEL}`}>
        <span className="text-accent">{p.index}</span>
        <span aria-hidden="true">—</span>
        <span>{p.category}</span>
      </p>

      <h1 className="mt-6 text-balance font-display text-case-display font-semibold uppercase text-fg">{p.name}</h1>
      <p className="mt-8 max-w-4xl text-balance text-case-lead text-fg-muted">{p.tagline}</p>

      {(p.links.live || p.links.code) && (
        <div className="mt-10 flex flex-wrap gap-3">
          {p.links.live && (
            <SoundLink external href={p.links.live} className={`${BUTTON} bg-accent text-[#040608] hover:bg-fg`}>
              {ui.live}
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </SoundLink>
          )}
          {p.links.code && (
            <SoundLink external href={p.links.code} className={`${BUTTON} border border-rule-strong text-fg hover:border-fg`}>
              {ui.code}
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </SoundLink>
          )}
        </div>
      )}

      {p.meta.length > 0 && (
        <dl className="mt-16 grid grid-cols-2 gap-x-6 border-t border-rule lg:grid-cols-4 lg:gap-x-8">
          {p.meta.map((fact) => (
            <div key={fact.label} className="min-w-0 border-b border-rule py-5 lg:border-b-0">
              <dt className={`text-fg-subtle ${LABEL}`}>{fact.label}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-fg">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}
