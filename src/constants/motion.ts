/**
 * Website global motion references.
 * Respect reduced-motion preferences at call sites where supported.
 */
export const motion = {
  exitMs: 150,
  enterMs: 210,
  moveMs: 400,
} as const;

export type MotionToken = keyof typeof motion;
