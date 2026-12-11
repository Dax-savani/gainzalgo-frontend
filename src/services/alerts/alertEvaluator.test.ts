import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { AlertRule } from '../../types/alerts';
import type { Candle } from '../../types/market';
import { evaluateAlertRules } from './alertEvaluator';

function candle(time: number, close: number): Candle {
  return {
    time,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1,
    isClosed: true,
  };
}

const rule: AlertRule = {
  id: 'rule-1',
  symbol: 'BTCUSDT',
  displaySymbol: 'BTC/USDT',
  timeframe: '15m',
  strategyId: 'sma_20_44',
  side: 'both',
  channels: { email: false, discord: true, webhook: false },
};

/** 90 closed candles: decline then rally — one SMA 20/44 BUY crossover at index 65. */
function crossingCandles(): Candle[] {
  return Array.from({ length: 90 }, (_, i) =>
    candle(i * 900, i < 50 ? 300 - i * 2 : 200 + (i - 50) * 6),
  );
}

describe('alertEvaluator', () => {
  it('does not mark historical bootstrap signals as deliverable', () => {
    const up = crossingCandles();
    const result = evaluateAlertRules({
      candles: up,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: [],
      lastEvaluated: {},
      isReplay: false,
      isHistoricalBootstrap: true,
    });
    assert.ok(result.signals.length >= 1);
    assert.equal(result.signals[0].strategyId, 'sma_20_44');
    assert.equal(result.deliverable.length, 0);
    assert.ok(result.nextLastEvaluated['rule-1:15m'] != null);
  });

  it('skips delivery while Replay is active', () => {
    const up = crossingCandles();
    const result = evaluateAlertRules({
      candles: up,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: [],
      lastEvaluated: {},
      isReplay: true,
      isHistoricalBootstrap: false,
    });
    assert.equal(result.deliverable.length, 0);
  });

  it('ignores disabled timeframe mismatches', () => {
    const up = crossingCandles();
    const result = evaluateAlertRules({
      candles: up,
      timeframe: '1h',
      rules: [rule],
      recentEventIds: [],
      lastEvaluated: {},
      isReplay: false,
      isHistoricalBootstrap: false,
    });
    assert.equal(result.matched.length, 0);
  });

  it('does not deliver while the crossover tip candle is still open', () => {
    const warm = Array.from({ length: 44 }, (_, i) => candle(i * 900, 100));
    const openTip: Candle = {
      time: 44 * 900,
      open: 400,
      high: 400,
      low: 400,
      close: 400,
      volume: 1,
      isClosed: false,
    };
    const openSeries = [...warm, openTip];
    const openEval = evaluateAlertRules({
      candles: openSeries,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: [],
      lastEvaluated: { 'rule-1:15m': 43 * 900 },
      isReplay: false,
      isHistoricalBootstrap: false,
    });
    assert.equal(openEval.deliverable.length, 0);
    assert.ok(
      !openEval.signals.some((signal) => signal.candleTime === openTip.time),
    );

    const closedSeries = [...warm, { ...openTip, isClosed: true }];
    const closedEval = evaluateAlertRules({
      candles: closedSeries,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: [],
      lastEvaluated: { 'rule-1:15m': 43 * 900 },
      isReplay: false,
      isHistoricalBootstrap: false,
    });
    const tipDeliveries = closedEval.deliverable.filter(
      (item) => item.signal.candleTime === openTip.time,
    );
    assert.equal(tipDeliveries.length, 1);
    assert.equal(tipDeliveries[0]?.signal.side, 'buy');

    const again = evaluateAlertRules({
      candles: closedSeries,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: tipDeliveries.map((item) => item.eventId),
      lastEvaluated: closedEval.nextLastEvaluated,
      isReplay: false,
      isHistoricalBootstrap: false,
    });
    assert.equal(
      again.deliverable.filter((item) => item.signal.candleTime === openTip.time)
        .length,
      0,
    );
  });
});
