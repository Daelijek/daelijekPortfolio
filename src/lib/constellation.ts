// Shared drawing for the particle-constellation backgrounds (site-wide ParticlesCanvas and
// the home page RightConstellationBackground). Physics stays in each component; this only
// draws, using batched paths (see canvasBatch.ts) instead of one draw call per line/dot.

import { CircleBatch, SegmentBatch, alphaRamp } from './canvasBatch';

/** A node of the animated constellation. */
export interface ConstellationParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pulseSpeed: number;
  pulsePhase: number;
  isHub: boolean;
}

/** Opacity / size constants that differ between the two backgrounds. */
export interface ConstellationLook {
  /** Max opacity of a line touching a hub / between two plain nodes. */
  hubLineAlpha: number;
  lineAlpha: number;
  /** Radius and max opacity of the lines drawn from nodes to the cursor. */
  mouseLinkRadius: number;
  mouseLinkAlpha: number;
  /** Hub radius multiplier: radius * (hubScale + pulse * hubPulseScale). */
  hubScale: number;
  hubPulseScale: number;
  hubAlpha: number;
  /** Plain node opacity: nodeAlpha + pulse * nodePulseAlpha. */
  nodeAlpha: number;
  nodePulseAlpha: number;
  /** Hub aura opacity: auraAlpha + pulse * auraPulseAlpha. */
  auraAlpha: number;
  auraPulseAlpha: number;
}

export type Rgb = { r: number; g: number; b: number };

/** Creates a painter for one theme colour. Call it once per effect run, not per frame. */
export function createConstellationPainter({ r, g, b }: Rgb, look: ConstellationLook) {
  const rgb = `${r}, ${g}, ${b}`;
  const hubLineStyles = alphaRamp(rgb, 0, look.hubLineAlpha);
  const lineStyles = alphaRamp(rgb, 0, look.lineAlpha);
  const mouseStyles = alphaRamp(rgb, 0, look.mouseLinkAlpha);
  const nodeStyles = alphaRamp(rgb, look.nodeAlpha, look.nodeAlpha + look.nodePulseAlpha);
  const auraStyles = alphaRamp(rgb, look.auraAlpha, look.auraAlpha + look.auraPulseAlpha);
  const hubStyles = alphaRamp(rgb, look.hubAlpha, look.hubAlpha);

  const hubHubLines = new SegmentBatch();
  const hubLines = new SegmentBatch();
  const plainLines = new SegmentBatch();
  const mouseLines = new SegmentBatch();
  const nodes = new CircleBatch();
  const hubs = new CircleBatch();
  const auras = new CircleBatch();

  const mouseRadius = look.mouseLinkRadius;
  const mouseRadiusSq = mouseRadius * mouseRadius;

  return function paint(
    ctx: CanvasRenderingContext2D,
    particles: ConstellationParticle[],
    mouse: { x: number; y: number },
    connectionDist: number,
    time: number
  ) {
    const distSq = connectionDist * connectionDist;
    const hasMouse = mouse.x > -500;
    const count = particles.length;

    for (let i = 0; i < count; i++) {
      const p1 = particles[i];

      for (let j = i + 1; j < count; j++) {
        const p2 = particles[j];
        const dx = p1.x - p2.x;
        if (dx > connectionDist || dx < -connectionDist) continue;
        const dy = p1.y - p2.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= distSq) continue;

        const t = 1 - Math.sqrt(d2) / connectionDist;
        if (p1.isHub && p2.isHub) hubHubLines.add(t, p1.x, p1.y, p2.x, p2.y);
        else if (p1.isHub || p2.isHub) hubLines.add(t, p1.x, p1.y, p2.x, p2.y);
        else plainLines.add(t, p1.x, p1.y, p2.x, p2.y);
      }

      if (hasMouse) {
        const mdx = p1.x - mouse.x;
        const mdy = p1.y - mouse.y;
        const md2 = mdx * mdx + mdy * mdy;
        if (md2 < mouseRadiusSq) {
          mouseLines.add(1 - Math.sqrt(md2) / mouseRadius, p1.x, p1.y, mouse.x, mouse.y);
        }
      }
    }

    hubHubLines.stroke(ctx, hubLineStyles, 1.0);
    hubLines.stroke(ctx, hubLineStyles, 0.6);
    plainLines.stroke(ctx, lineStyles, 0.6);
    mouseLines.stroke(ctx, mouseStyles, 0.8);

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const pulse = Math.sin(time * p.pulseSpeed + p.pulsePhase) * 0.5 + 0.5;
      if (p.isHub) {
        const radius = p.radius * (look.hubScale + pulse * look.hubPulseScale);
        hubs.add(1, p.x, p.y, radius);
        auras.add(pulse, p.x, p.y, radius * 2.8);
      } else {
        nodes.add(pulse, p.x, p.y, p.radius);
      }
    }

    nodes.fill(ctx, nodeStyles);
    hubs.fill(ctx, hubStyles);
    auras.fill(ctx, auraStyles);
  };
}

/** Theme accent colours used by the canvas backgrounds. */
export function themeRgb(theme: string): Rgb {
  switch (theme) {
    case 'cyan': return { r: 0, g: 243, b: 255 };
    case 'amber': return { r: 255, g: 184, b: 0 };
    case 'crimson': return { r: 255, g: 0, b: 85 };
    case 'obsidian': return { r: 255, g: 255, b: 255 };
    default: return { r: 0, g: 255, b: 159 }; // Acid Green
  }
}
