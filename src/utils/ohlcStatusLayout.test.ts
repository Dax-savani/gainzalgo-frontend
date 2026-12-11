import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getOhlcStatusLayout } from './ohlcStatusLayout';

describe('ohlcStatusLayout', () => {
  it('keeps Close and price change on the same row at common widths', () => {
    for (const width of [320, 360, 393, 412, 440]) {
      const layout = getOhlcStatusLayout(width);
      assert.equal(layout.closeSharesRowWithChange, true);
      assert.equal(layout.estimatedRowCount, 3);
    }
  });

  it('does not introduce a separate price-change-only row in the normal layout', () => {
    const layout = getOhlcStatusLayout(360);
    assert.equal(layout.closeSharesRowWithChange, true);
    // status + OHL + combined close/change — not 4 rows with a lone change line
    assert.ok(layout.estimatedRowCount < 4);
  });
});
