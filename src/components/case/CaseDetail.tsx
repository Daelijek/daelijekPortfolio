import CaseList from './CaseList';
import CaseSection from './CaseSection';
import { LABEL } from './layout';
import type { CaseDetail as CaseDetailData, CaseUi } from './types';

/**
 * 5. Optional: one architecture choice or real technical problem — a heading, a paragraph,
 * its points, and short facts that can be checked in the repository.
 */
export default function CaseDetail({ detail, ui, index }: { detail?: CaseDetailData; ui: CaseUi; index: string }) {
  if (!detail) return null;
  const { title, body, points, notes } = detail;

  return (
    <CaseSection id="case-detail" index={index} label={ui.detail}>
      {title && <h3 className="max-w-3xl text-balance font-sans text-case-title font-semibold text-fg">{title}</h3>}
      {body && <p className="mt-6 max-w-[62ch] text-case-body text-fg-muted">{body}</p>}
      <CaseList items={points} className="mt-10 max-w-3xl" />

      {notes.length > 0 && (
        <div className="mt-14 border-t border-rule pt-6">
          <h4 className={`text-fg-subtle ${LABEL}`}>{ui.engineeringNotes}</h4>
          <ul className="mt-4 flex flex-wrap gap-x-10 gap-y-2 font-mono text-sm text-fg">
            {notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </CaseSection>
  );
}
