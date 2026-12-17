// Batched canvas drawing.
//
// Calling beginPath/stroke with a fresh rgba() string for every line or dot costs one draw
// call each; with a few hundred lines per frame that dominates the frame on weak CPUs.
// These helpers group shapes by a quantized opacity (ALPHA_STEPS levels, invisible to the
// eye) and draw each group as one path with one stroke/fill.

export const ALPHA_STEPS = 16;

/**
 * rgba() styles for `t` from 0 to 1, mapped linearly onto [minAlpha, maxAlpha].
 * `null` marks a fully transparent level that is skipped when drawing.
 */
export function alphaRamp(rgb: string, minAlpha: number, maxAlpha: number): (string | null)[] {
  const styles: (string | null)[] = [];
  for (let k = 0; k <= ALPHA_STEPS; k++) {
    const alpha = minAlpha + (k / ALPHA_STEPS) * (maxAlpha - minAlpha);
    styles.push(alpha <= 0 ? null : `rgba(${rgb}, ${alpha.toFixed(4)})`);
  }
  return styles;
}

const bucketOf = (t: number) => Math.round(Math.max(0, Math.min(1, t)) * ALPHA_STEPS);

const createBuckets = () => Array.from({ length: ALPHA_STEPS + 1 }, () => [] as number[]);

/** Line segments grouped by opacity. */
export class SegmentBatch {
  private buckets = createBuckets();

  /** `t` (0..1) selects the opacity level from the style ramp passed to `stroke`. */
  add(t: number, x1: number, y1: number, x2: number, y2: number) {
    this.buckets[bucketOf(t)].push(x1, y1, x2, y2);
  }

  /** Strokes every group and empties the batch for the next frame. */
  stroke(ctx: CanvasRenderingContext2D, styles: (string | null)[], lineWidth: number) {
    for (let k = 0; k <= ALPHA_STEPS; k++) {
      const b = this.buckets[k];
      if (b.length === 0) continue;
      const style = styles[k];
      if (style) {
        ctx.beginPath();
        for (let i = 0; i < b.length; i += 4) {
          ctx.moveTo(b[i], b[i + 1]);
          ctx.lineTo(b[i + 2], b[i + 3]);
        }
        ctx.strokeStyle = style;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
      b.length = 0;
    }
  }
}

/** Filled circles grouped by opacity. */
export class CircleBatch {
  private buckets = createBuckets();

  add(t: number, x: number, y: number, r: number) {
    this.buckets[bucketOf(t)].push(x, y, r);
  }

  fill(ctx: CanvasRenderingContext2D, styles: (string | null)[]) {
    for (let k = 0; k <= ALPHA_STEPS; k++) {
      const b = this.buckets[k];
      if (b.length === 0) continue;
      const style = styles[k];
      if (style) {
        ctx.beginPath();
        for (let i = 0; i < b.length; i += 3) {
          const x = b[i];
          const y = b[i + 1];
          const r = b[i + 2];
          ctx.moveTo(x + r, y); // start a new sub-path so circles are not joined by lines
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fillStyle = style;
        ctx.fill();
      }
      b.length = 0;
    }
  }
}
