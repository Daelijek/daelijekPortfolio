import CaseList from './CaseList';
import CaseSection from './CaseSection';
import { LABEL } from './layout';
import type { CaseUi, ProjectCase } from './types';

/**
 * 3. Context: the problem (why it was built) and the solution (how), side by side on wide
 * screens so they read as a pair; the solution carries its 3–4 short points.
 */
export default function CaseContext({ project: p, ui, index }: { project: ProjectCase; ui: CaseUi; index: string }) {
  const { problem, solution, points } = p.context;
  if (!problem && !solution) return null;

  return (
    <CaseSection id="case-context" index={index} label={ui.context}>
      <div className="grid grid-cols-1 gap-x-12 gap-y-14 md:grid-cols-2">
        {problem && (
          <div>
            <h3 className={`text-fg-subtle ${LABEL}`}>{ui.problem}</h3>
            <p className="mt-5 text-case-text text-fg">{problem}</p>
          </div>
        )}
        {solution && (
          <div>
            <h3 className={`text-fg-subtle ${LABEL}`}>{ui.solution}</h3>
            <p className="mt-5 text-case-text text-fg">{solution}</p>
            <CaseList items={points} className="mt-8 border-t border-rule pt-8" />
          </div>
        )}
      </div>
    </CaseSection>
  );
}
