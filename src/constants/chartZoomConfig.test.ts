import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CHART_ZOOM_CONFIG,
  isValidPriceVisibleRange,
  sanitizePriceVisibleRange,
} from './chartZoomConfig';

describe('chartZoomConfig', () => {
  it('enables Android price-axis zoom prerequisites', () => {
    assert.equal(CHART_ZOOM_CONFIG.handleScroll.vertTouchDrag, true);
    assert.equal(CHART_ZOOM_CONFIG.handleScale.axisPressedMouseMove.price, true);
    assert.equal(CHART_ZOOM_CONFIG.handleScale.axisPressedMouseMove.time, true);
    assert.equal(CHART_ZOOM_CONFIG.handleScale.axisDoubleClickReset.price, true);
    assert.equal(CHART_ZOOM_CONFIG.handleScale.pinch, true);
  });

  it('removes the prior restrictive minBarSpacing of 3', () => {
    assert.ok(CHART_ZOOM_CONFIG.timeScale.minBarSpacing <= 0.5);
    assert.equal(CHART_ZOOM_CONFIG.timeScale.maxBarSpacing, 0);
  });

  it('rejects invalid price ranges and sanitizes tiny spans', () => {
    assert.equal(isValidPriceVisibleRange(null), false);
    assert.equal(isValidPriceVisibleRange({ from: 100, to: 100 }), false);
    assert.equal(isValidPriceVisibleRange({ from: Number.NaN, to: 1 }), false);
    assert.equal(isValidPriceVisibleRange({ from: 90, to: 110 }), true);

    const sanitized = sanitizePriceVisibleRange(100, 100);
    assert.ok(sanitized);
    assert.ok(sanitized.to - sanitized.from >= CHART_ZOOM_CONFIG.priceRange.minPositiveSpan);

    assert.equal(sanitizePriceVisibleRange(Number.POSITIVE_INFINITY, 1), null);
  });

  it('preserves ordered and reversed valid ranges', () => {
    assert.deepEqual(sanitizePriceVisibleRange(120, 100), {
      from: 100,
      to: 120,
    });
  });
});
