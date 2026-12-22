import CaseMedia from './CaseMedia';
import { HEADING } from './layout';
import type { CaseDevice, CaseFeature, CaseUi } from './types';

const TITLE = 'text-balance text-xl font-semibold leading-snug text-fg sm:text-2xl';
const BODY = 'mt-3 max-w-[48ch] text-pretty text-case-body text-fg-muted';

/**
 * 4. What it does: each feature next to the screen that proves it, on a plate in the
 * project's colour. Phone screens stand three in a row; wide screens take one row each,
 * because three small desktop captures would be unreadable. Features without a screenshot
 * are plain text columns.
 *
 * Plates use overflow-clip, not hidden: a hidden box is a scroll container and would capture
 * the view() timeline of `case-rise`.
 */
export default function CaseFeatures({ features, device, ui }: { features: CaseFeature[]; device: CaseDevice; ui: CaseUi }) {
  if (features.length === 0) return null;
  const illustrated = features.every((f) => f.shot);

  return (
    <section aria-labelledby="case-features" className="pb-section">
      <h2 id="case-features" className={HEADING}>
        {ui.features}
      </h2>

      {illustrated && device === 'screen' ? (
        <ul className="mt-12 space-y-16 lg:space-y-6">
          {features.map(({ title, body, shot }) => (
            <li key={title} className="grid grid-cols-1 items-center gap-x-14 gap-y-6 lg:grid-cols-12">
              <div className="order-last lg:order-none lg:col-span-4">
                <h3 className={TITLE}>{title}</h3>
                <p className={BODY}>{body}</p>
              </div>
              <div className="overflow-clip rounded-2xl bg-plate pl-6 pt-6 sm:pl-12 sm:pt-12 lg:col-span-8 lg:rounded-3xl">
                {/* Desktop captures are 2:1 with wide empty margins: the crop keeps the content readable. */}
                <div className="case-rise relative aspect-[3/2] overflow-hidden rounded-tl-xl bg-canvas">
                  {shot && <CaseMedia frame={shot} sizes="(min-width: 1024px) 1200px, 140vw" className="object-cover object-top" />}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-12 grid grid-cols-1 gap-x-6 gap-y-14 md:grid-cols-3">
          {features.map(({ title, body, shot }) => (
            <li key={title} className="min-w-0">
              {illustrated && shot && (
                <div className="mb-7 h-[26rem] overflow-clip rounded-2xl bg-plate px-6 pt-10 lg:h-[30rem] lg:rounded-3xl">
                  <div className="case-rise mx-auto max-w-[17rem] rounded-[2.25rem] bg-black p-1.5">
                    <div className="relative aspect-[9/19.5] overflow-hidden rounded-[1.9rem] bg-canvas">
                      <CaseMedia frame={shot} sizes="272px" className="object-cover object-top" />
                    </div>
                  </div>
                </div>
              )}
              <h3 className={TITLE}>{title}</h3>
              <p className={BODY}>{body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
