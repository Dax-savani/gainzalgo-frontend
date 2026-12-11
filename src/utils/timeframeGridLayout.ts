/**
 * Equal-width timeframe tile metrics for Chart options.
 * Website reference: 4 columns, ~97×44 tiles at 440px viewport (406px content).
 */

export const TIMEFRAME_GRID_GAP = 8;
export const TIMEFRAME_GRID_MAX_COLUMNS = 4;
/** Comfortable interactive floor; visible website height is 44. */
export const TIMEFRAME_TILE_MIN_WIDTH = 48;
export const TIMEFRAME_TILE_MIN_HEIGHT = 48;
export const TIMEFRAME_TILE_VISIBLE_HEIGHT = 44;

export interface TimeframeGridMetrics {
  columns: number;
  tileWidth: number;
  gap: number;
}

/**
 * Choose a consistent column count that keeps every tile ≥ min width.
 * Incomplete rows stay left-aligned when tiles use fixed `tileWidth` (no flexGrow).
 */
export function getTimeframeColumnCount(
  contentWidth: number,
  options?: { maxColumns?: number; minTileWidth?: number; gap?: number },
): number {
  const maxColumns = options?.maxColumns ?? TIMEFRAME_GRID_MAX_COLUMNS;
  const minTileWidth = options?.minTileWidth ?? TIMEFRAME_TILE_MIN_WIDTH;
  const gap = options?.gap ?? TIMEFRAME_GRID_GAP;

  if (!(contentWidth > 0)) {
    return maxColumns;
  }

  for (let cols = maxColumns; cols >= 2; cols -= 1) {
    const tileWidth = (contentWidth - (cols - 1) * gap) / cols;
    if (tileWidth >= minTileWidth) {
      return cols;
    }
  }
  return 2;
}

export function getTimeframeTileWidth(
  contentWidth: number,
  columns: number,
  gap: number = TIMEFRAME_GRID_GAP,
): number {
  if (!(contentWidth > 0) || columns < 1) {
    return 0;
  }
  return (contentWidth - (columns - 1) * gap) / columns;
}

export function getTimeframeGridMetrics(
  contentWidth: number,
): TimeframeGridMetrics {
  const gap = TIMEFRAME_GRID_GAP;
  const columns = getTimeframeColumnCount(contentWidth, { gap });
  const tileWidth = getTimeframeTileWidth(contentWidth, columns, gap);
  return { columns, tileWidth, gap };
}

/** Leading edge x-offset for tile index within a row (left-aligned incomplete rows). */
export function getTimeframeTileOffset(
  indexInRow: number,
  tileWidth: number,
  gap: number = TIMEFRAME_GRID_GAP,
): number {
  return indexInRow * (tileWidth + gap);
}
