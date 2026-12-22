import { HEADING } from './layout';
import type { CaseUi, ProjectCase } from './types';

/** 5. What I did personally, beside the stack grouped by where it was used. */
export default function CaseRole({ project: p, ui }: { project: ProjectCase; ui: CaseUi }) {
  const { body, stack } = p.role;
  if (!body && stack.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-x-14 gap-y-16 pb-section lg:grid-cols-2">
      {body && (
        <section aria-labelledby="case-role">
          <h2 id="case-role" className={HEADING}>
            {ui.myRole}
          </h2>
          <p className="mt-6 max-w-[56ch] text-pretty text-case-text text-fg-muted">{body}</p>
        </section>
      )}
      {stack.length > 0 && (
        <section aria-labelledby="case-stack">
          <h2 id="case-stack" className={HEADING}>
            {ui.stack}
          </h2>
          <dl className="mt-6 space-y-5">
            {stack.map((group) => (
              <div key={group.label} className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[9.5rem_1fr]">
                <dt className="text-case-body text-fg-subtle">{group.label}</dt>
                <dd className="text-pretty text-case-body text-fg">{group.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
