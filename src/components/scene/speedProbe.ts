const FRAME_60 = 1000 / 60;

/**
 * Tells when a device cannot keep up: true once the average of the last `frames` drawn frames
 * is slower than `slowMs`. It adds up the drawn steps (`dt`, in 60 fps frames) and never looks
 * at the clock, so time spent off screen or in a hidden tab does not count as slowness.
 */
export function createSpeedProbe(slowMs: number, frames: number) {
  let count = 0;
  let total = 0;
  return (dt: number): boolean => {
    total += dt * FRAME_60;
    if (++count < frames) return false;
    const slow = total / count > slowMs;
    count = 0;
    total = 0;
    return slow;
  };
}
