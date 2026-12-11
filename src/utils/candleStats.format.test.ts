import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatOhlcPrice,
  formatOhlcSignedChange,
  formatSignedPercent,
} from './candleStats';

describe('compact OHLC formatting', () => {
  it('omits thousands separators for compact status display', () => {
    assert.equal(formatOhlcPrice(47996.38), '47996.38');
    assert.equal(formatOhlcPrice(48035.75), '48035.75');
    assert.notEqual(formatOhlcPrice(47996.38).includes(','), true);
  });

  it('formats signed change and percent without clipping helpers', () => {
    assert.equal(formatOhlcSignedChange(-129.02), '-129.02');
    assert.equal(formatOhlcSignedChange(12.5), '+12.50');
    assert.equal(formatOhlcSignedChange(0), '0.00');
    assert.equal(formatSignedPercent(-0.27), '-0.27%');
    assert.equal(formatSignedPercent(0), '0.00%');
  });
});
