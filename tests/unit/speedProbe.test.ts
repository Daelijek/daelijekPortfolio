import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSpeedProbe } from '@/components/scene/speedProbe';

describe('speed probe', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const run = (probe: (dt: number) => boolean, dt: number, n: number) => Array.from({ length: n }, () => probe(dt)).some(Boolean);

  it('reports a device that keeps dropping frames', () => {
    expect(run(createSpeedProbe(45, 50), 4, 50)).toBe(true);
  });

  it('stays quiet at a normal speed, even after a long pause off screen', () => {
    const probe = createSpeedProbe(45, 50);
    expect(run(probe, 1, 30)).toBe(false);
    vi.advanceTimersByTime(60_000); // the loop is stopped; it resumes with dt = 1
    expect(run(probe, 1, 200)).toBe(false);
  });
});
