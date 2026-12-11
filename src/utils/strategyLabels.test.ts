import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEMO_STRATEGY_DISCLOSURE,
  DEMO_STRATEGY_ID,
  DEMO_STRATEGY_LABEL,
  DEMO_STRATEGY_WEBHOOK_LABEL,
  LEGACY_EMA_STRATEGY_ID,
} from '../types/signals';

describe('strategy labels', () => {
  it('keeps a concise UI label and an honest disclosure', () => {
    assert.equal(DEMO_STRATEGY_ID, 'sma_20_44');
    assert.equal(DEMO_STRATEGY_LABEL, 'MA 20/44');
    assert.equal(DEMO_STRATEGY_WEBHOOK_LABEL, 'SMA 20/44');
    assert.match(DEMO_STRATEGY_DISCLOSURE, /Demo crossover/i);
    assert.match(DEMO_STRATEGY_DISCLOSURE, /completed candles/i);
    assert.match(DEMO_STRATEGY_DISCLOSURE, /not GainzAlgo V2 Alpha/i);
  });

  it('retains the legacy EMA id for migration only', () => {
    assert.equal(LEGACY_EMA_STRATEGY_ID, 'demo-ema-9-21');
    assert.notEqual(LEGACY_EMA_STRATEGY_ID, DEMO_STRATEGY_ID);
  });
});
