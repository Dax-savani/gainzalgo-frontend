/**
 * Professional chart zoom / scale interaction defaults (LWC 5.3).
 *
 * Root cause of prior restricted Android price-axis zoom:
 * `handleScroll.vertTouchDrag: false` caused Lightweight Charts to treat
 * vertical touches on the price scale as page scroll (see LWC #1445 / #1775),
 * which blocked touch-based price-axis scaling.
 */
export const CHART_ZOOM_CONFIG = {
  handleScroll: {
    mouseWheel: true,
    pressedMouseMove: true,
    horzTouchDrag: true,
    /** Required for Android price-axis drag zoom and manual vertical pan. */
    vertTouchDrag: true,
  },
  handleScale: {
    mouseWheel: true,
    pinch: true,
    axisPressedMouseMove: {
      time: true,
      price: true,
    },
    axisDoubleClickReset: {
      time: true,
      price: true,
    },
  },
  timeScale: {
    /** Library default is 0.5 — prior app value of 3 blocked close candle inspection. */
    minBarSpacing: 0.5,
    /** 0 = no application max (library safety still applies). */
    maxBarSpacing: 0,
    barSpacing: 7,
  },
  priceRange: {
    /** Reject non-finite or zero/negative spans before setVisibleRange. */
    minPositiveSpan: 1e-8,
  },
} as const;

export type ChartZoomConfig = typeof CHART_ZOOM_CONFIG;

/** Validate a price-scale visible range before applying it. */
export function isValidPriceVisibleRange(
  range: { from: number; to: number } | null | undefined,
  minSpan: number = CHART_ZOOM_CONFIG.priceRange.minPositiveSpan,
): range is { from: number; to: number } {
  if (!range) {
    return false;
  }
  const { from, to } = range;
  if (![from, to].every((value) => typeof value === 'number' && Number.isFinite(value))) {
    return false;
  }
  return to - from >= minSpan;
}

/**
 * Clamp an attempted manual price range to a safe finite span.
 * Does not invent market prices — only guards invalid numeric input.
 */
export function sanitizePriceVisibleRange(
  from: number,
  to: number,
  minSpan: number = CHART_ZOOM_CONFIG.priceRange.minPositiveSpan,
): { from: number; to: number } | null {
  if (![from, to].every((value) => typeof value === 'number' && Number.isFinite(value))) {
    return null;
  }
  let low = Math.min(from, to);
  let high = Math.max(from, to);
  if (high - low < minSpan) {
    const mid = (low + high) / 2;
    low = mid - minSpan / 2;
    high = mid + minSpan / 2;
  }
  if (![low, high].every(Number.isFinite) || high - low < minSpan) {
    return null;
  }
  return { from: low, to: high };
}
