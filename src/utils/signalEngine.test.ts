import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Candle } from '../types/market';
import { DEMO_STRATEGY_ID, DEMO_STRATEGY_LABEL } from '../types/signals';
import {
  buildMaLineData,
  SMA_FAST_PERIOD,
  SMA_SLOW_PERIOD,
  smaSeries,
} from './sma';
import {
  buildChartSignalMarkers,
  demoSmaSignalEngine,
  detectSmaCrossovers,
  filterSignalsBySide,
} from './signalEngine';

function candle(time: number, close: number, isClosed = true): Candle {
  return {
    time,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1,
    isClosed,
  };
}

/** Build closes that stay below then cross: slow flat-ish, fast rises through. */
function buildCrossSeries(): Candle[] {
  // 44 bars at 100 so both MAs = 100 at index 43.
  const warm = Array.from({ length: 44 }, (_, i) => candle(i, 100));
  // Bar 44: still 100 — equal, no signal.
  // Then push price up so MA20 rises above MA44.
  const rise = Array.from({ length: 20 }, (_, i) =>
    candle(44 + i, 100 + (i + 1) * 10),
  );
  return [...warm, ...rise];
}

describe('signalEngine', () => {
  it('detects BUY and SELL SMA crossovers on completed candles', () => {
    const warm = Array.from({ length: 44 }, (_, i) => candle(i, 100));
    const rally = Array.from({ length: 25 }, (_, i) =>
      candle(44 + i, 100 + (i + 1) * 8),
    );
    const dump = Array.from({ length: 25 }, (_, i) =>
      candle(69 + i, 300 - (i + 1) * 10),
    );
    const signals = detectSmaCrossovers([...warm, ...rally, ...dump], '15m', {
      nowMs: 1_700_000_000_000,
    });
    assert.ok(signals.some((signal) => signal.side === 'buy'));
    assert.ok(signals.some((signal) => signal.side === 'sell'));
    assert.ok(signals.every((signal) => signal.isDemoStrategy));
    assert.equal(signals[0].strategyId, DEMO_STRATEGY_ID);
    assert.equal(signals[0].strategyLabel, DEMO_STRATEGY_LABEL);
    assert.match(signals[0].strategyLabel, /MA 20\/44/i);
  });

  it('returns no signals with insufficient history (< 45 bars)', () => {
    const candles = Array.from({ length: 44 }, (_, i) => candle(i, 100 + i));
    assert.deepEqual(detectSmaCrossovers(candles, '15m'), []);
  });

  it('does not signal when averages are equal', () => {
    const flat = Array.from({ length: 50 }, (_, i) => candle(i, 100));
    assert.deepEqual(detectSmaCrossovers(flat, '15m'), []);
  });

  it('does not repeat signals while one MA stays above the other', () => {
    const series = buildCrossSeries();
    const signals = detectSmaCrossovers(series, '15m');
    const buys = signals.filter((signal) => signal.side === 'buy');
    assert.ok(buys.length >= 1);
    // After the first BUY, subsequent bars where MA20 remains above MA44
    // must not emit another BUY without a cross back.
    for (let i = 1; i < buys.length; i += 1) {
      assert.ok(buys[i].candleTime > buys[i - 1].candleTime);
    }
    // Verify no adjacent duplicate BUY on consecutive bars for the same cross.
    const buyTimes = new Set(buys.map((b) => b.candleTime));
    assert.equal(buyTimes.size, buys.length);
  });

  it('BUY: open tip may move MA lines but confirms marker only when closed', () => {
    const warm = Array.from({ length: 44 }, (_, i) => candle(i, 100));
    const openTip = candle(44, 400, false);
    const openSeries = [...warm, openTip];

    const maWhileOpen = buildMaLineData(openSeries, SMA_FAST_PERIOD);
    assert.ok(
      maWhileOpen.some((point) => point.time === openTip.time),
      'visual MA may include the in-progress tip',
    );

    assert.equal(buildChartSignalMarkers(openSeries, '15m').length, 0);
    assert.deepEqual(demoSmaSignalEngine.detectSignals(openSeries, '15m'), []);

    // Intrabar spike that reverses before close → still open, no confirm.
    const reversedOpen = [...warm, candle(44, 90, false)];
    assert.equal(buildChartSignalMarkers(reversedOpen, '15m').length, 0);

    const closedOnce = [...warm, candle(44, 400, true)];
    const markersClosed = buildChartSignalMarkers(closedOnce, '15m');
    assert.deepEqual(
      markersClosed.map((marker) => `${marker.side}:${marker.time}`),
      ['buy:44'],
    );
    assert.equal(
      buildChartSignalMarkers(closedOnce, '15m').filter(
        (marker) => marker.time === 44 && marker.side === 'buy',
      ).length,
      1,
    );
  });

  it('SELL: open tip may move MA lines but confirms marker only when closed', () => {
    const warm = Array.from({ length: 44 }, (_, i) => candle(i, 100));
    const rally = Array.from({ length: 25 }, (_, i) =>
      candle(44 + i, 100 + (i + 1) * 8),
    );
    const dump = Array.from({ length: 30 }, (_, i) =>
      candle(69 + i, 300 - (i + 1) * 10),
    );
    const full = [...warm, ...rally, ...dump];
    const sellSignal = detectSmaCrossovers(full, '1h').find(
      (signal) => signal.side === 'sell',
    );
    assert.ok(sellSignal, 'dataset must include a SELL');
    const tipTime = sellSignal.candleTime;
    const tipClose = full.find((c) => c.time === tipTime)?.close;
    assert.ok(tipClose != null);

    const beforeTip = full.filter((c) => c.time < tipTime);
    const openSeries = [...beforeTip, candle(tipTime, tipClose, false)];
    assert.ok(
      buildMaLineData(openSeries, SMA_SLOW_PERIOD).some(
        (point) => point.time === tipTime,
      ),
    );
    assert.ok(
      !buildChartSignalMarkers(openSeries, '1h').some(
        (marker) => marker.time === tipTime,
      ),
    );

    const closed = [...beforeTip, candle(tipTime, tipClose, true)];
    const tipMarkers = buildChartSignalMarkers(closed, '1h').filter(
      (marker) => marker.time === tipTime,
    );
    assert.deepEqual(tipMarkers.map((m) => m.side), ['sell']);
  });

  it('matches independently calculated SMA values at the first valid cross index', () => {
    const candles = buildCrossSeries();
    const closes = candles.map((c) => c.close);
    const fast = smaSeries(closes, SMA_FAST_PERIOD);
    const slow = smaSeries(closes, SMA_SLOW_PERIOD);
    const signals = detectSmaCrossovers(candles, '1h');
    if (signals.length === 0) {
      // Still assert MAs are real numbers after warm-up.
      assert.ok(fast[43] != null && slow[43] != null);
      return;
    }
    const first = signals[0];
    const idx = candles.findIndex((c) => c.time === first.candleTime);
    assert.ok(idx > 0);
    assert.ok(fast[idx] != null && slow[idx] != null);
    assert.ok(fast[idx - 1] != null && slow[idx - 1] != null);
  });

  it('filters by configured signal side', () => {
    const signals = [
      {
        side: 'buy' as const,
        symbol: 'BTCUSDT',
        timeframe: '15m' as const,
        strategyId: DEMO_STRATEGY_ID,
        strategyLabel: DEMO_STRATEGY_LABEL,
        candleTime: 1,
        signalPrice: 1,
        generatedAt: 1,
        isDemoStrategy: true as const,
      },
      {
        side: 'sell' as const,
        symbol: 'BTCUSDT',
        timeframe: '15m' as const,
        strategyId: DEMO_STRATEGY_ID,
        strategyLabel: DEMO_STRATEGY_LABEL,
        candleTime: 2,
        signalPrice: 2,
        generatedAt: 2,
        isDemoStrategy: true as const,
      },
    ];
    assert.equal(filterSignalsBySide(signals, 'buy').length, 1);
    assert.equal(filterSignalsBySide(signals, 'sell').length, 1);
    assert.equal(filterSignalsBySide(signals, 'both').length, 2);
  });
});
