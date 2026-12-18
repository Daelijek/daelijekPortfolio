import CaseSection from './CaseSection';
import { LABEL } from './layout';
import type { CaseFact, CaseUi } from './types';

/** 6. Optional: real figures — large values over small labels, separated by hairlines only. */
export default function CaseResults({ results, ui, index }: { results?: CaseFact[]; ui: CaseUi; index: string }) {
  if (!results || results.length === 0) return null;

  return (
    <CaseSection id="case-results" index={index} label={ui.results}>
      <dl className="grid grid-cols-1 gap-x-8 gap-y-10 xs:grid-cols-2 xl:grid-cols-4">
        {results.map((fact) => (
          <div key={fact.label} className="flex min-w-0 flex-col-reverse gap-3 border-t border-rule pt-6">
            <dt className={`text-fg-subtle ${LABEL}`}>{fact.label}</dt>
            <dd className="break-words font-display text-case-stat font-semibold text-fg">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </CaseSection>
  );
}
