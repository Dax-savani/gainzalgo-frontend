import { touchTargets } from '../constants/theme';

/** Android-practical minimum interactive edge length (dp). */
export const MIN_TOUCH_TARGET_DP = touchTargets.min;

/**
 * Expand a compact visual control toward the 48dp floor without changing
 * the drawn glyph size — callers apply the returned minWidth/minHeight.
 */
export function ensureMinTouchSize(
  visualSize: number,
  minimum: number = MIN_TOUCH_TARGET_DP,
): number {
  if (!Number.isFinite(visualSize) || visualSize <= 0) {
    return minimum;
  }
  return Math.max(visualSize, minimum);
}

/**
 * Symmetric hitSlop that grows a control of `visualSize` up to `minimum`.
 * Returns zeros when the visual already meets the floor.
 * Prefer {@link verticalHitSlopToReachMinTouch} for horizontally packed rows.
 */
export function hitSlopToReachMinTouch(
  visualSize: number,
  minimum: number = MIN_TOUCH_TARGET_DP,
): { top: number; bottom: number; left: number; right: number } {
  const pad = Math.max(0, Math.ceil((minimum - visualSize) / 2));
  return { top: pad, bottom: pad, left: pad, right: pad };
}

/**
 * Vertical-only hitSlop for compact chrome in a horizontal row.
 * Keeps left/right at 0 so adjacent 48dp targets do not overlap.
 */
export function verticalHitSlopToReachMinTouch(
  visualSize: number,
  minimum: number = MIN_TOUCH_TARGET_DP,
): { top: number; bottom: number; left: number; right: number } {
  const pad = Math.max(0, Math.ceil((minimum - visualSize) / 2));
  return { top: pad, bottom: pad, left: 0, right: 0 };
}

/**
 * Adjacent packed controls overlap when opposing horizontal hitSlop exceeds gap.
 */
export function adjacentHorizontalTouchOverlap(options: {
  gap: number;
  hitSlopLeft: number;
  hitSlopRight: number;
}): boolean {
  return options.hitSlopLeft + options.hitSlopRight > options.gap;
}
