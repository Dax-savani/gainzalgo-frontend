/**
 * Verified GainzAlgo brand symbol geometry (website SVG).
 * viewBox origin: 5.59 5.12 20.82 21.76
 */
export const BRAND_VIEWBOX = {
  minX: 5.59,
  minY: 5.12,
  width: 20.82,
  height: 21.76,
} as const;

export const BRAND_VIEWBOX_ATTR = `${BRAND_VIEWBOX.minX} ${BRAND_VIEWBOX.minY} ${BRAND_VIEWBOX.width} ${BRAND_VIEWBOX.height}`;

export const BRAND_BARS = [
  { x: 5.59, y: 11.65, width: 5.28, height: 15.23, rx: 0.74 },
  { x: 13.36, y: 17.87, width: 5.28, height: 9.01, rx: 0.74 },
  { x: 21.13, y: 5.12, width: 5.28, height: 21.76, rx: 0.74 },
] as const;

/** Watermark proportions from 440×956 CSS-pixel mobile viewport. */
export const BRAND_WATERMARK = {
  symbolWidth: 16.1875,
  symbolHeight: 16.921875,
  symbolMarginRight: 2.915,
  wordmarkFontSize: 22,
  /**
   * Inter 700 at 22px needs a line box taller than the font size so RN does
   * not clip descenders (the lowercase "g" in GainzAlgo).
   */
  wordmarkLineHeight: 28,
  wordmarkLetterSpacing: -0.8932,
  combinedWidth: 119.640625,
  /** Tall enough for symbol + Inter descenders without clipping. */
  outerHeight: 34,
  /** Placement references — applied in Phase 02, not in the shared component. */
  leftOffset: 16,
  bottomOffset: 46,
  opacity: 1,
} as const;
