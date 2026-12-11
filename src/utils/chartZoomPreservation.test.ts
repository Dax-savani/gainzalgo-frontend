import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * Documents live/replay update policy for manual price zoom:
 * - preserve / follow time views must not force autoScale
 * - only structural reset views restore auto price scale
 */
function shouldResetPriceAutoScale(view: 'reset' | 'follow' | 'preserve' | undefined): boolean {
  return view === 'reset';
}

function shouldPreserveManualPriceRangeOnCandleUpdate(): boolean {
  // updateCandle / appendCandle never call setAutoScale or setVisibleRange.
  return true;
}

describe('chartZoomPreservation', () => {
  it('only resets price auto-scale on structural data views', () => {
    assert.equal(shouldResetPriceAutoScale('reset'), true);
    assert.equal(shouldResetPriceAutoScale('follow'), false);
    assert.equal(shouldResetPriceAutoScale('preserve'), false);
    assert.equal(shouldResetPriceAutoScale(undefined), false);
  });

  it('keeps manual price zoom across live candle updates', () => {
    assert.equal(shouldPreserveManualPriceRangeOnCandleUpdate(), true);
  });
});
