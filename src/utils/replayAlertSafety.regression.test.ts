import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { evaluateAlertRules } from '../services/alerts/alertEvaluator';
import type { AlertRule } from '../types/alerts';
import type { Candle } from '../types/market';
import { shouldDeliverSignal } from './alertDeduplication';
import {
  canStepBackward,
  createReplaySnapshot,
  delayForSpeed,
  initialPosition,
  jumpToHistoricalEnd,
  stepBackward,
  stepForward,
  visibleCandlesFromPosition,
} from './replayEngine';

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
  id: 'rule-replay-safety',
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

describe('Replay alert safety regressions', () => {
  it('never marks Replay signals as deliverable live alerts', () => {
    const up = crossingCandles();
    const evaluation = evaluateAlertRules({
      candles: up,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: [],
      lastEvaluated: {},
      isReplay: true,
      isHistoricalBootstrap: false,
    });
    assert.equal(evaluation.deliverable.length, 0);
    assert.equal(
      shouldDeliverSignal({
        eventId: 'x',
        recentEventIds: [],
        lastEvaluatedCandleTime: undefined,
        candleTime: 200,
        isReplay: true,
        isHistoricalBootstrap: false,
      }),
      false,
    );
  });

  it('does not deliver a Replay backlog after returning to live without new candles', () => {
    const up = crossingCandles();
    const duringReplay = evaluateAlertRules({
      candles: up,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: [],
      lastEvaluated: {},
      isReplay: true,
      isHistoricalBootstrap: false,
    });
    assert.equal(duringReplay.deliverable.length, 0);

    const afterExitBootstrap = evaluateAlertRules({
      candles: up,
      timeframe: '15m',
      rules: [rule],
      recentEventIds: duringReplay.nextRecentEventIds,
      lastEvaluated: duringReplay.nextLastEvaluated,
      isReplay: false,
      isHistoricalBootstrap: true,
    });
    assert.equal(afterExitBootstrap.deliverable.length, 0);
  });

  it('preserves Replay position across speed delay recomputation', () => {
    const candles = Array.from({ length: 40 }, (_, i) =>
      candle(100 + i, 1000 + i),
    );
    const snapshot = createReplaySnapshot(candles, '15m', candles[10].time);
    assert.ok(snapshot);
    let position = initialPosition(snapshot!);
    position = stepForward(position, snapshot!.candles.length, 1);
    position = stepForward(position, snapshot!.candles.length, 1);
    const before = position;
    assert.equal(delayForSpeed(1), 350);
    assert.equal(delayForSpeed(2), 175);
    assert.equal(position, before);
    assert.deepEqual(
      visibleCandlesFromPosition(snapshot!, position).map((c) => c.time),
      candles.slice(0, position).map((c) => c.time),
    );
  });

  it('enforces session start floor for backward stepping', () => {
    const candles = Array.from({ length: 20 }, (_, i) =>
      candle(100 + i, 1000 + i),
    );
    const snapshot = createReplaySnapshot(candles, '15m', candles[5].time);
    assert.ok(snapshot);
    const min = initialPosition(snapshot!);
    let position = jumpToHistoricalEnd(snapshot!.candles.length);
    position = stepBackward(position, min, 3);
    assert.ok(position >= min);
    while (canStepBackward(position, min)) {
      position = stepBackward(position, min, 1);
    }
    assert.equal(position, min);
    assert.equal(canStepBackward(position, min), false);
  });
});
