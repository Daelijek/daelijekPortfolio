import type { ReactNode } from 'react';
import { LABEL } from './layout';
import Reveal from './Reveal';

interface CaseSectionProps {
  id: string;
  /** Section number, e.g. "01". */
  index: string;
  label: string;
  children: ReactNode;
}

/**
 * The repeating unit of the case study: a hairline, a sticky label column (3/12) and the
 * content column (9/12). Every section uses it, which is what keeps the rhythm identical
 * across projects.
 */
export default function CaseSection({ id, index, label, children }: CaseSectionProps) {
  return (
    <section aria-labelledby={id} className="border-t border-rule py-section">
      <Reveal className="grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-12">
        <header className="lg:col-span-3">
          <div className={`flex items-baseline gap-3 lg:sticky lg:top-28 lg:flex-col lg:gap-2 ${LABEL}`}>
            <span className="text-accent">{index}</span>
            <h2 id={id} className="text-fg-subtle">
              {label}
            </h2>
          </div>
        </header>
        <div className="min-w-0 lg:col-span-9">{children}</div>
      </Reveal>
    </section>
  );
}
