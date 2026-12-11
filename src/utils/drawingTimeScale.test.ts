import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  extrapolateLogicalFromUnixTime,
  extrapolateUnixTimeFromLogical,
  resolveCoordinateFromTime,
  resolveTimeFromCoordinate,
} from './drawingTimeScale';

describe('drawingTimeScale', () => {
  const bars = [1_700_000_000, 1_700_000_900, 1_700_001_800] as const; // 15m
  const tf = 900;

  it('extrapolates future unix times from logical indices beyond the last bar', () => {
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: 3,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      bars[2] + tf,
    );
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: 2.5,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      bars[2] + 0.5 * tf,
    );
  });

  it('maps logical indices inside the series without inventing gaps', () => {
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: 0,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      bars[0],
    );
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: 1,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      bars[1],
    );
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: 0.5,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      bars[0] + 0.5 * tf,
    );
  });

  it('round-trips future times through logical extrapolation', () => {
    const future = bars[2] + 3 * tf;
    const logical = extrapolateLogicalFromUnixTime({
      time: future,
      barTimes: bars,
      timeframeSeconds: tf,
    });
    assert.equal(logical, 5);
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: logical!,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      future,
    );
  });

  it('uses native time when present and extrapolates when native is null', () => {
    assert.equal(
      resolveTimeFromCoordinate({
        coordinateX: 10,
        nativeTime: bars[1],
        logical: 99,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      bars[1],
    );
    assert.equal(
      resolveTimeFromCoordinate({
        coordinateX: 999,
        nativeTime: null,
        logical: 4,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      bars[2] + 2 * tf,
    );
  });

  it('falls back to logicalToCoordinate for future times when native x is null', () => {
    const future = bars[2] + 2 * tf;
    const x = resolveCoordinateFromTime({
      time: future,
      nativeCoordinate: null,
      barTimes: bars,
      timeframeSeconds: tf,
      logicalToCoordinate: (logical) => logical * 10,
    });
    assert.equal(x, 40); // logical 4 → 40
  });

  it('keeps anchors stable when a new live bar arrives (absolute unix time)', () => {
    const futureAnchor = bars[2] + 2 * tf;
    const afterLiveBar = [...bars, bars[2] + tf];
    const logicalBefore = extrapolateLogicalFromUnixTime({
      time: futureAnchor,
      barTimes: bars,
      timeframeSeconds: tf,
    });
    const logicalAfter = extrapolateLogicalFromUnixTime({
      time: futureAnchor,
      barTimes: afterLiveBar,
      timeframeSeconds: tf,
    });
    assert.equal(logicalBefore, 4);
    assert.equal(logicalAfter, 4);
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: logicalAfter!,
        barTimes: afterLiveBar,
        timeframeSeconds: tf,
      }),
      futureAnchor,
    );
  });

  it('rejects invalid timeframe or empty series', () => {
    assert.equal(
      extrapolateUnixTimeFromLogical({
        logical: 3,
        barTimes: [],
        timeframeSeconds: tf,
      }),
      null,
    );
    assert.equal(
      extrapolateLogicalFromUnixTime({
        time: 1,
        barTimes: bars,
        timeframeSeconds: 0,
      }),
      null,
    );
  });

  it('does not clamp future times to the last candle open', () => {
    const future = bars[2] + 5 * tf;
    assert.notEqual(future, bars[2]);
    assert.equal(
      extrapolateLogicalFromUnixTime({
        time: future,
        barTimes: bars,
        timeframeSeconds: tf,
      }),
      7,
    );
    assert.equal(
      resolveCoordinateFromTime({
        time: future,
        nativeCoordinate: null,
        barTimes: bars,
        timeframeSeconds: tf,
        logicalToCoordinate: (logical) => logical,
      }),
      7,
    );
  });

  it('prefers native coordinate when LWC already maps the time', () => {
    assert.equal(
      resolveCoordinateFromTime({
        time: bars[1],
        nativeCoordinate: 123,
        barTimes: bars,
        timeframeSeconds: tf,
        logicalToCoordinate: () => 999,
      }),
      123,
    );
  });
});
