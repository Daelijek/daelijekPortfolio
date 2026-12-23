import type { ReactNode } from 'react';
import { BudgetWidget, ExportWidget, SpendingWidget } from './AppWidgets';
import { HEADING } from './layout';
import type { CaseFact, CaseFeature, CaseUi } from './types';

const TILE = 'min-w-0 overflow-clip rounded-2xl bg-panel p-6 sm:p-9 lg:rounded-3xl lg:p-10';
const TITLE = 'text-balance text-[clamp(1.375rem,2vw,1.875rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-fg';
const BODY = 'mt-3 max-w-[46ch] text-pretty text-case-body text-fg-muted';

const Text = ({ feature }: { feature: CaseFeature }) => (
  <div>
    <h3 className={TITLE}>{feature.title}</h3>
    <p className={BODY}>{feature.body}</p>
  </div>
);

/**
 * 4. Features of a case that opens with the 3D phone. The gallery right above has already
 * shown whole screens, so here every feature gets one enlarged part of the interface, in
 * tiles of different weight, and the project figures close the grid.
 */
export default function CaseBento({ features, results = [], ui }: { features: CaseFeature[]; results?: CaseFact[]; ui: CaseUi }) {
  const [budget, analytics, report] = features;
  const tile = (feature: CaseFeature | undefined, look: string, widget: ReactNode) =>
    feature && (
      <li className={`${TILE} ${look}`}>
        <Text feature={feature} />
        {widget}
      </li>
    );

  return (
    <section aria-labelledby="case-features" className="pb-section">
      <h2 id="case-features" className={HEADING}>
        {ui.features}
      </h2>
      <ul className="mt-10 grid grid-cols-1 gap-4 lg:mt-12 lg:grid-cols-12 lg:gap-5">
        {tile(budget, 'grid items-center gap-10 lg:col-span-12 lg:grid-cols-2 lg:py-16', <BudgetWidget />)}
        {tile(analytics, 'flex flex-col justify-between gap-9 lg:col-span-5', <SpendingWidget />)}
        {tile(report, 'flex flex-col justify-between gap-9 lg:col-span-7', <ExportWidget />)}
      </ul>
      {results.length > 0 && (
        <dl aria-label={ui.results} className="mt-12 grid grid-cols-2 gap-x-6 gap-y-9 lg:mt-16 lg:grid-cols-4">
          {results.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-col-reverse justify-end gap-2 border-t border-rule-strong pt-5">
              <dt className="text-case-body text-fg-muted">{fact.label}</dt>
              <dd className="text-case-stat font-semibold text-fg">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
