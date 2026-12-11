import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Candle } from '../types/market';
import {
  buildChartSignalMarkers,
  detectSmaCrossovers,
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

/**
 * Live finals rally hard enough to BUY; reconstructed aggregate-trade path stays
 * flat at the warm-up close so no crossover yet — markers must follow Replay.
 */
function buildDivergentLiveVsReconstructed(): {
  liveFinals: Candle[];
  reconstructedVisible: Candle[];
  tipTime: number;
} {
  const warm = Array.from({ length: 44 }, (_, i) => candle(i, 100));
  const liveRally = Array.from({ length: 20 }, (_, i) =>
    candle(44 + i, 100 + (i + 1) * 10),
  );
  const liveFinals = [...warm, ...liveRally];
  const reconstructedVisible = [
    ...warm,
    ...Array.from({ length: 20 }, (_, i) => candle(44 + i, 100)),
  ];
  return {
    liveFinals,
    reconstructedVisible,
    tipTime: liveFinals[liveFinals.length - 1].time,
  };
}

describe('Replay signal markers (aggregate-trade divergence)', () => {
  it('uses reconstructed visible candles, not live final OHLC, for markers', () => {
    const { liveFinals, reconstructedVisible, tipTime } =
      buildDivergentLiveVsReconstructed();

    const liveSignals = detectSmaCrossovers(liveFinals, '15m');
    const reconstructedSignals = detectSmaCrossovers(
      reconstructedVisible,
      '15m',
    );

    assert.ok(
      liveSignals.some((signal) => signal.side === 'buy'),
      'live finals must produce at least one BUY for this dataset',
    );
    assert.equal(
      reconstructedSignals.length,
      0,
      'flat reconstructed path must not cross yet',
    );

    const liveMarkers = buildChartSignalMarkers(liveFinals, '15m');
    const replayMarkers = buildChartSignalMarkers(reconstructedVisible, '15m');

    assert.ok(liveMarkers.some((marker) => marker.side === 'buy'));
    assert.equal(replayMarkers.length, 0);
    assert.deepEqual(
      replayMarkers.map((m) => `${m.side}:${m.time}`),
      reconstructedSignals.map((s) => `${s.side}:${s.candleTime}`),
    );

    // Stepping forward onto the live path (as candle Replay would) reveals markers.
    const steppedForwardMarkers = buildChartSignalMarkers(liveFinals, '15m');
    assert.ok(steppedForwardMarkers.some((marker) => marker.side === 'buy'));

    // Stepping back from a series that already crossed removes tip-time markers.
    const crossed = liveFinals;
    const tipBuyTime = liveSignals[0]?.candleTime;
    assert.ok(tipBuyTime != null);
    const beforeCross = crossed.filter((c) => c.time < tipBuyTime);
    const steppedBack = buildChartSignalMarkers(beforeCross, '15m');
    assert.ok(steppedBack.every((marker) => marker.time < tipBuyTime));
    assert.ok(tipTime >= tipBuyTime);
  });

  it('does not confirm markers on an incomplete reconstructed tip', () => {
    const warm = Array.from({ length: 44 }, (_, i) => candle(i, 100));
    const withOpenTip = [...warm, candle(44, 400, false)];
    const markers = buildChartSignalMarkers(withOpenTip, '1m');
    assert.equal(markers.length, 0);
    assert.ok(!markers.some((marker) => marker.time === 44));
  });
});
