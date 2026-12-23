// The scroll story of a mobile app case as numbers: scroll progress (0..1) -> what the object does.
// Shared by the 3D scene, the text steps and the poster fallback, so they cannot drift apart.

/** Layers of the model, front to back. Each one carries an app screen, in the order of the steps. */
export const LAYERS = ['Screen', 'Logic', 'Api', 'Data'] as const;

export const STEP_IDS = ['hero', 'budget', 'analytics', 'export', 'assistant'] as const;
export type StepId = (typeof STEP_IDS)[number];

/** Range of scroll progress in which each text step is on screen. The gap is pure motion. */
export const STEP_RANGE: Record<StepId, readonly [number, number]> = {
  hero: [0, 0.12],
  budget: [0.22, 0.42],
  analytics: [0.42, 0.62],
  export: [0.62, 0.82],
  assistant: [0.82, 1.01],
};

export const stepAt = (p: number): StepId | null => STEP_IDS.find((id) => p >= STEP_RANGE[id][0] && p < STEP_RANGE[id][1]) ?? null;

/** Still picture for the moment: the closed phone, then the stack with the current screen lit. */
export const posterAt = (p: number): StepId => stepAt(p) ?? (p < 0.17 ? 'hero' : 'budget');

export type Track = readonly (readonly [at: number, value: number])[];

/** Value of a keyframe track at `p`, eased between keys. */
export function sample(track: Track, p: number): number {
  if (p <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) {
    const [at, value] = track[i];
    if (p <= at) {
      const [from, start] = track[i - 1];
      const t = (p - from) / (at - from);
      return start + (value - start) * t * t * (3 - 2 * t);
    }
  }
  return track[track.length - 1][1];
}

/**
 * Frame of the Blender animation (scripts/blender/cutaway.py): 200 is the closed phone,
 * 150 the four layers apart. The story plays 200 -> 150 and stays open.
 */
export const FRAME: Track = [[0, 200], [0.08, 200], [0.24, 150], [1, 150]];
/** Object turn and tilt, degrees. */
export const YAW: Track = [[0, -20], [0.08, -24], [0.24, -40], [0.78, -34], [0.88, -20], [1, -16]];
export const PITCH: Track = [[0, 5], [0.24, 9], [1, 8]];
/** Camera distance on a wide screen, and the object width that must stay in view. */
export const DISTANCE: Track = [[0, 8], [0.08, 8], [0.24, 9.4], [0.78, 9], [1, 8.8]];
export const FIT_WIDTH: Track = [[0, 1.9], [0.08, 1.9], [0.24, 4.2], [0.62, 3.6], [0.88, 2], [1, 1.9]];
/** Height of the light that sweeps down the phone as it opens. */
export const LASER: Track = [[0, 2.4], [0.04, 2.4], [0.18, -2.4], [1, -2.4]];
/** Light in the seams. */
export const GLOW: Track = [[0, 1.2], [0.24, 1.3], [1, 1.2]];

// Half of the time (in progress) one screen takes to give way to the next.
const TURN = 0.04;

/** How far a layer has left the stack (0..1): its text is over and the next screen is in front. */
export function leftOf(layer: number, p: number): number {
  if (layer === LAYERS.length - 1) return 0;
  const [, to] = STEP_RANGE[STEP_IDS[layer + 1]];
  return sample([[to - TURN, 0], [to + TURN, 1]], p);
}

/** How much the screens behind the front one are dimmed (0..1), once the texts begin. */
export const DIM: Track = [[0.17, 0], [0.26, 1]];
