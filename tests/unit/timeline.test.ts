import { describe, expect, it } from 'vitest';
import { FRAME, STEP_IDS, STEP_RANGE, leftOf, posterAt, sample, stepAt } from '@/components/scene/timeline';

const middle = (id: (typeof STEP_IDS)[number]) => (STEP_RANGE[id][0] + Math.min(1, STEP_RANGE[id][1])) / 2;

describe('case story timeline', () => {
  it('goes from the closed phone to the last screen', () => {
    expect(stepAt(0)).toBe('hero');
    expect(stepAt(1)).toBe('assistant');
    expect([0, 0.5, 1].map((p) => sample(FRAME, p))).toEqual([200, 150, 150]);
  });

  it('never shows two steps at once', () => {
    const ranges = STEP_IDS.map((id) => STEP_RANGE[id]);
    ranges.slice(1).forEach(([from], i) => expect(from).toBeGreaterThanOrEqual(ranges[i][1]));
  });

  it('has a still picture of its own for every step', () => {
    expect(STEP_IDS.map((id) => posterAt(middle(id)))).toEqual([...STEP_IDS]);
  });

  it('keeps the described screen in front: only the earlier ones have left', () => {
    STEP_IDS.slice(1).forEach((id, front) => {
      expect([0, 1, 2, 3].map((layer) => leftOf(layer, middle(id)))).toEqual([0, 1, 2, 3].map((layer) => (layer < front ? 1 : 0)));
    });
  });
});
