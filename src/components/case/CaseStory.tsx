import type { CaseUi, ProjectCase } from './types';

/**
 * 3. Why it exists and how it was solved. The problem is the largest running text on the
 * page; the solution answers it from an indented, quieter column.
 */
export default function CaseStory({ project: p, ui }: { project: ProjectCase; ui: CaseUi }) {
  const { problem, solution } = p.context;
  if (!problem && !solution) return null;

  return (
    <div className="grid grid-cols-1 gap-y-14 py-section lg:grid-cols-12 lg:gap-y-20">
      {problem && (
        <section aria-labelledby="case-problem" className="lg:col-span-10">
          <h2 id="case-problem" className="text-xl font-semibold text-tint">
            {ui.problem}
          </h2>
          <p className="mt-4 text-pretty text-case-statement font-medium text-fg">{problem}</p>
        </section>
      )}
      {solution && (
        <section aria-labelledby="case-solution" className="lg:col-span-7 lg:col-start-6">
          <h2 id="case-solution" className="text-xl font-semibold text-tint">
            {ui.solution}
          </h2>
          <p className="mt-4 max-w-[62ch] text-pretty text-case-text text-fg-muted">{solution}</p>
        </section>
      )}
    </div>
  );
}
