/**
 * Horizontal auto-zoom while drawing into the empty future pane.
 *
 * Expands the visible logical range (more future + wider span) when the
 * active pointer sits in the right edge zone. Does not invent candles or
 * touch the price scale — callers apply the range via setVisibleLogicalRange.
 */

export const DRAWING_AUTO_ZOOM_CONFIG = {
  /** Fraction of plot width treated as the right auto-zoom edge. */
  edgeRatio: 0.14,
  edgeMinPx: 36,
  edgeMaxPx: 88,
  /** Logical bars added per second at full edge strength. */
  barsPerSecond: 16,
  /** Hard cap on visible logical span during auto-zoom (anti-runaway). */
  maxVisibleLogicalBars: 420,
  /** Keep at least this many bars of empty future beyond the last candle. */
  minFuturePadBars: 3,
  /** Per-frame expansion clamp to avoid jitter on slow devices. */
  maxBarsPerFrame: 1.35,
} as const;

export type DrawingAutoZoomConfig = typeof DRAWING_AUTO_ZOOM_CONFIG;

export function rightAutoZoomEdgeWidth(
  plotWidth: number,
  config: DrawingAutoZoomConfig = DRAWING_AUTO_ZOOM_CONFIG,
): number {
  if (!Number.isFinite(plotWidth) || plotWidth <= 0) {
    return 0;
  }
  const raw = plotWidth * config.edgeRatio;
  return Math.min(config.edgeMaxPx, Math.max(config.edgeMinPx, raw));
}

/**
 * 0 when outside the right edge zone; 1 at (or past) the plot's right border.
 */
export function rightAutoZoomStrength(
  plotX: number,
  plotWidth: number,
  config: DrawingAutoZoomConfig = DRAWING_AUTO_ZOOM_CONFIG,
): number {
  if (
    !Number.isFinite(plotX) ||
    !Number.isFinite(plotWidth) ||
    plotWidth <= 0
  ) {
    return 0;
  }
  const edge = rightAutoZoomEdgeWidth(plotWidth, config);
  if (edge <= 0) {
    return 0;
  }
  const start = plotWidth - edge;
  if (plotX < start) {
    return 0;
  }
  if (plotX >= plotWidth) {
    return 1;
  }
  return Math.min(1, Math.max(0, (plotX - start) / edge));
}

export type AutoZoomLogicalRange = { from: number; to: number };

/**
 * Compute the next visible logical range for drawing auto-zoom.
 * Returns null when no change should be applied (limits reached / no strength).
 */
export function computeDrawingAutoZoomRange(input: {
  from: number;
  to: number;
  barCount: number;
  strength: number;
  dtMs: number;
  config?: DrawingAutoZoomConfig;
}): AutoZoomLogicalRange | null {
  const config = input.config ?? DRAWING_AUTO_ZOOM_CONFIG;
  const { from, to, barCount, strength, dtMs } = input;
  if (
    ![from, to, barCount, strength, dtMs].every(
      (value) => typeof value === 'number' && Number.isFinite(value),
    )
  ) {
    return null;
  }
  if (strength <= 0 || dtMs <= 0 || barCount <= 0) {
    return null;
  }

  const clampedStrength = Math.min(1, Math.max(0, strength));
  const delta = Math.min(
    config.maxBarsPerFrame,
    (config.barsPerSecond * dtMs) / 1000 * clampedStrength,
  );
  if (delta <= 0) {
    return null;
  }

  const lastIndex = barCount - 1;
  const span = Math.max(to - from, 1);
  let nextTo = to + delta;
  let nextFrom = from;

  // Prefer growing future space under the finger.
  const minTo = lastIndex + config.minFuturePadBars;
  if (nextTo < minTo) {
    nextTo = minTo;
  }

  let nextSpan = nextTo - nextFrom;
  if (nextSpan > config.maxVisibleLogicalBars) {
    // Span capped: pan right so future keeps expanding without runaway zoom-out.
    nextFrom = nextTo - config.maxVisibleLogicalBars;
    nextSpan = config.maxVisibleLogicalBars;
  }

  // Never shrink the window while auto-zooming.
  if (nextSpan < span) {
    nextFrom = nextTo - span;
  }

  if (
    Math.abs(nextFrom - from) < 1e-6 &&
    Math.abs(nextTo - to) < 1e-6
  ) {
    return null;
  }

  return { from: nextFrom, to: nextTo };
}

/** True while placement or an active edit should allow edge auto-zoom. */
export function drawingModeAllowsAutoZoom(
  mode: string,
  hasActiveEditPointer: boolean,
): boolean {
  if (mode === 'placing') {
    return true;
  }
  if (mode === 'editing' || hasActiveEditPointer) {
    return true;
  }
  return false;
}
