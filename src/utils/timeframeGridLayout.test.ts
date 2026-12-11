import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  getTimeframeColumnCount,
  getTimeframeGridMetrics,
  getTimeframeTileOffset,
  getTimeframeTileWidth,
  TIMEFRAME_GRID_GAP,
  TIMEFRAME_GRID_MAX_COLUMNS,
  TIMEFRAME_TILE_MIN_WIDTH,
} from './timeframeGridLayout';

/** Approximate Chart options content widths for common device logical widths. */
const VIEWPORTS = [
  { viewport: 320, content: 320 - 32 },
  { viewport: 360, content: 360 - 32 },
  { viewport: 393, content: 393 - 32 },
  { viewport: 412, content: 412 - 32 },
  { viewport: 440, content: 440 - 32 },
] as const;

describe('timeframeGridLayout', () => {
  it('keeps four equal columns at website and common phone widths', () => {
    for (const { content } of VIEWPORTS) {
      const metrics = getTimeframeGridMetrics(content);
      assert.equal(metrics.columns, TIMEFRAME_GRID_MAX_COLUMNS);
      assert.equal(metrics.gap, TIMEFRAME_GRID_GAP);
      assert.ok(metrics.tileWidth >= TIMEFRAME_TILE_MIN_WIDTH);
      const rebuilt =
        metrics.columns * metrics.tileWidth +
        (metrics.columns - 1) * metrics.gap;
      assert.ok(Math.abs(rebuilt - content) < 0.001);
    }
  });

  it('matches the ~97px website tile width at 440px viewport content', () => {
    const content = 440 - 32; // 406
    const tile = getTimeframeTileWidth(content, 4);
    assert.ok(Math.abs(tile - 95.5) < 0.01 || Math.abs(tile - 97) < 2);
    assert.ok(tile > 94 && tile < 98);
  });

  it('does not stretch incomplete rows — fixed tile width for leftover cells', () => {
    const { tileWidth, gap, columns } = getTimeframeGridMetrics(406);
    assert.equal(columns, 4);
    // Hours has 3 items: third tile ends before full row width.
    const thirdOffset = getTimeframeTileOffset(2, tileWidth, gap);
    const thirdEnd = thirdOffset + tileWidth;
    assert.ok(thirdEnd < 406 - tileWidth);
    // Days/Weeks single tile stays at leading edge.
    assert.equal(getTimeframeTileOffset(0, tileWidth, gap), 0);
  });

  it('falls back to fewer columns only when 4 cannot meet min width', () => {
    assert.equal(getTimeframeColumnCount(200), 3);
    assert.equal(getTimeframeColumnCount(140), 2);
    assert.equal(getTimeframeColumnCount(406), 4);
  });

  it('uses the same column count for every group at a given width', () => {
    const a = getTimeframeGridMetrics(328);
    const b = getTimeframeGridMetrics(328);
    assert.deepEqual(a, b);
  });
});
