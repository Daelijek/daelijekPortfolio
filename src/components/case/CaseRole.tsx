import CaseSection from './CaseSection';
import { LABEL } from './layout';
import type { CaseUi, ProjectCase } from './types';

/**
 * 4. Role & stack: what I did personally, then the stack as rows of "where it was used ->
 * what" (text, no icon wall), then the interface palette if the project has one.
 */
export default function CaseRole({ project: p, ui, index }: { project: ProjectCase; ui: CaseUi; index: string }) {
  const { body, stack, palette } = p.role;
  if (!body && stack.length === 0) return null;

  return (
    <CaseSection id="case-role" index={index} label={ui.roleAndStack}>
      {body && (
        <>
          <h3 className={`text-fg-subtle ${LABEL}`}>{ui.myRole}</h3>
          <p className="mt-5 max-w-[68ch] text-case-text text-fg">{body}</p>
        </>
      )}

      {stack.length > 0 && (
        <div className={body ? 'mt-16' : ''}>
          <h3 className={`text-fg-subtle ${LABEL}`}>{ui.stack}</h3>
          <dl className="mt-5 border-t border-rule">
            {stack.map((group) => (
              <div key={group.label} className="grid grid-cols-1 gap-2 border-b border-rule py-5 sm:grid-cols-[12rem_1fr] sm:gap-8">
                <dt className={`pt-1 text-fg-subtle ${LABEL}`}>{group.label}</dt>
                <dd className="text-case-body text-fg">{group.items.join('  ·  ')}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {palette.length > 0 && (
        <div className="mt-14">
          <h3 className={`text-fg-subtle ${LABEL}`}>{ui.palette}</h3>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
            {palette.map((swatch) => (
              <li key={swatch.hex + swatch.name} className="flex min-w-0 items-center gap-3">
                <span aria-hidden="true" className="h-9 w-9 shrink-0 rounded-full border border-rule-strong" style={{ backgroundColor: swatch.hex }} />
                <span className="min-w-0">
                  <span className="block truncate text-sm text-fg">{swatch.name}</span>
                  <span className="block font-mono text-xs uppercase text-fg-subtle">{swatch.hex}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </CaseSection>
  );
}
