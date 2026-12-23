import { HEADING } from './layout';
import type { CaseCutawayText, CaseUi } from './types';

/** 5. Real choices from the code: how each one works, and what happens when it fails. */
export default function CaseDecisions({ decisions, ui }: { decisions: CaseCutawayText['decisions']; ui: CaseUi }) {
  return (
    <section aria-labelledby="case-decisions" className="pb-section">
      <h2 id="case-decisions" className={HEADING}>
        {ui.decisions}
      </h2>
      <ul className="mt-8 lg:mt-12">
        {decisions.map(({ title, body, result }) => (
          <li key={title} className="grid grid-cols-1 gap-x-10 gap-y-4 border-t border-rule-strong py-8 lg:grid-cols-12 lg:py-10">
            <h3 className="text-balance text-[clamp(1.375rem,2vw,1.875rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-fg lg:col-span-4">{title}</h3>
            <p className="max-w-[52ch] text-pretty text-case-text text-fg-muted lg:col-span-5">{body}</p>
            <p className="text-pretty text-case-body text-fg lg:col-span-3">{result}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
