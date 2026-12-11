import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { toMarketUiStatus } from './chart';

describe('toMarketUiStatus', () => {
  it('requires a fresh live event before reporting LIVE', () => {
    assert.equal(
      toMarketUiStatus('connected', {
        isLoading: false,
        hasFreshLiveEvent: true,
        hasError: false,
        hasCandles: true,
      }),
      'live',
    );
  });

  it('reports STALE when connected without a fresh live event', () => {
    assert.equal(
      toMarketUiStatus('connected', {
        isLoading: false,
        hasFreshLiveEvent: false,
        hasError: false,
        hasCandles: true,
      }),
      'stale',
    );
  });

  it('does not claim LIVE from historical candles alone', () => {
    assert.notEqual(
      toMarketUiStatus('disconnected', {
        isLoading: false,
        hasFreshLiveEvent: false,
        hasError: false,
        hasCandles: true,
      }),
      'live',
    );
  });
});
