import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildMaLineData,
  lastSma,
  SMA_FAST_PERIOD,
  SMA_MIN_CROSSOVER_CANDLES,
  SMA_SLOW_PERIOD,
  smaSeries,
} from './sma';

describe('sma', () => {
  it('computes independent SMA 20/44 values with warm-up nulls', () => {
    const values = Array.from({ length: 50 }, (_, i) => 100 + i);
    const fast = smaSeries(values, SMA_FAST_PERIOD);
    const slow = smaSeries(values, SMA_SLOW_PERIOD);

    for (let i = 0; i < SMA_FAST_PERIOD - 1; i += 1) {
      assert.equal(fast[i], null);
    }
    for (let i = 0; i < SMA_SLOW_PERIOD - 1; i += 1) {
      assert.equal(slow[i], null);
    }

    // Independently: average of closes [0..19] = 100+…+119 / 20 = 109.5
    assert.equal(fast[19], 109.5);
    // Average of [30..49] = (130+…+149)/20 = 139.5
    assert.equal(fast[49], 139.5);

    // Independently: average of [0..43] = (100+…+143)/44 = 121.5
    assert.equal(slow[43], 121.5);
    assert.equal(lastSma(values, SMA_SLOW_PERIOD), slow[slow.length - 1]);
  });

  it('does not fabricate values before sufficient history', () => {
    const short = Array.from({ length: 19 }, (_, i) => 10 + i);
    assert.ok(smaSeries(short, 20).every((value) => value == null));
    assert.equal(lastSma(short, 20), null);
  });

  it('handles invalid closes without fabricating window averages', () => {
    const values = [10, 11, Number.NaN, 13, 14, 15];
    const series = smaSeries(values, 3);
    assert.equal(series[0], null);
    assert.equal(series[1], null);
    assert.equal(series[2], null); // NaN in window
    assert.equal(series[3], null); // still contains NaN
    assert.equal(series[4], null); // window indices 2..4 still contains NaN
    assert.equal(series[5], (13 + 14 + 15) / 3);
  });

  it('builds chart line data omitting warm-up points', () => {
    const candles = Array.from({ length: 25 }, (_, i) => ({
      time: 1_700_000_000 + i * 60,
      close: 100 + i,
    }));
    const points = buildMaLineData(candles, 20);
    assert.equal(points.length, 6);
    assert.equal(points[0].time, candles[19].time);
    assert.equal(points[0].value, smaSeries(candles.map((c) => c.close), 20)[19]);
  });

  it('documents crossover warm-up as 45 completed candles', () => {
    assert.equal(SMA_MIN_CROSSOVER_CANDLES, 45);
    assert.equal(SMA_FAST_PERIOD, 20);
    assert.equal(SMA_SLOW_PERIOD, 44);
  });
});
