import Image from 'next/image';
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

const BUTTON = 'group inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full px-6 text-[0.9375rem] font-medium transition-colors';
const ARROW = 'h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5';

/**
 * 1. First screen, readable in one glance: what it is (name, one line), where to see it
 * (links), what it looks like (cover) and the facts a reviewer scans for (role, period,
 * platform, status). No entrance animation, so the title and cover paint immediately (LCP).
 */
export default function CaseHero({ project: p, ui, allProjectsHref }: CaseHeroProps) {
  // Without a live site the repository is the main action.
  const codeIsPrimary = !p.links.live;

  return (
    <header>
      {/* The fixed brand stamp sits top-left, so this link is right-aligned (below it on phones). */}
      <div className="flex pt-24 sm:justify-end sm:pt-8">
        <SoundLink href={allProjectsHref} className={`group inline-flex min-h-11 items-center gap-2 text-fg-muted transition-colors hover:text-fg ${LABEL}`}>
          <ArrowLeft aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
          {ui.allProjects}
        </SoundLink>
      </div>

      <div className="mt-6 grid grid-cols-1 items-center gap-x-14 gap-y-12 sm:mt-10 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <h1 className="text-balance text-case-display font-semibold text-fg">{p.name}</h1>
          <p className="mt-6 max-w-[34ch] text-pretty text-case-lead text-fg-muted sm:max-w-[44ch]">{p.tagline}</p>

          {(p.links.live || p.links.code) && (
            <div className="mt-9 flex flex-wrap gap-3">
              {p.links.live && (
                <SoundLink external href={p.links.live} className={`${BUTTON} bg-fg text-canvas hover:bg-white`}>
                  {ui.live}
                  <ArrowUpRight aria-hidden="true" className={ARROW} />
                </SoundLink>
              )}
              {p.links.code && (
                <SoundLink
                  external
                  href={p.links.code}
                  className={`${BUTTON} ${codeIsPrimary ? 'bg-fg text-canvas hover:bg-white' : 'border border-rule-strong text-fg hover:border-fg'}`}
                >
                  {ui.code}
                  <ArrowUpRight aria-hidden="true" className={ARROW} />
                </SoundLink>
              )}
            </div>
          )}
        </div>

        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-plate lg:col-span-7 lg:rounded-3xl">
          <Image src={p.cover} alt={p.title} fill preload sizes="(min-width: 1400px) 740px, (min-width: 1024px) 56vw, 100vw" className="object-cover" />
        </div>
      </div>

      {p.meta.length > 0 && (
        <dl className="mt-12 grid grid-cols-1 gap-x-8 gap-y-6 xs:grid-cols-2 lg:mt-16 lg:grid-cols-4">
          {p.meta.map((fact) => (
            <div key={fact.label} className="min-w-0">
              <dt className={`text-fg-subtle ${LABEL}`}>{fact.label}</dt>
              <dd className="mt-1 max-w-[30ch] text-base leading-snug text-fg">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}
