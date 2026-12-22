import { HEADING } from './layout';
import type { CaseDetail as CaseDetailData, CaseFact, CaseUi } from './types';

/**
 * 6. Optional closing panel in the theme's colour: how it is built (one architecture
 * choice and its consequences) and the project's figures.
 */
export default function CaseDetail({ detail, results = [], ui }: { detail?: CaseDetailData; results?: CaseFact[]; ui: CaseUi }) {
  if (!detail && results.length === 0) return null;

  return (
    <div className="mb-section rounded-2xl bg-panel px-6 py-10 sm:p-12 lg:rounded-3xl lg:p-16">
      {detail && (
        <section aria-label={detail.title ?? ui.detail} className="grid grid-cols-1 gap-x-14 gap-y-10 lg:grid-cols-2">
          <div>
            <h2 className={HEADING}>{detail.title ?? ui.detail}</h2>
            {detail.body && <p className="mt-6 max-w-[56ch] text-pretty text-case-text text-fg-muted">{detail.body}</p>}
          </div>
          {detail.points.length > 0 && (
            <ul className="divide-y divide-rule-strong self-end">
              {detail.points.map((point) => (
                <li key={point} className="py-5 text-pretty text-case-body text-fg first:pt-0 last:pb-0">
                  {point}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {results.length > 0 && (
        <dl aria-label={ui.results} className={`grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4 ${detail ? 'mt-14 lg:mt-20' : ''}`}>
          {results.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-col-reverse justify-end gap-2">
              <dt className="text-case-body text-fg-muted">{fact.label}</dt>
              <dd className="text-case-stat font-semibold text-fg">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
