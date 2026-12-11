/**
 * Future / empty-pane time conversion for drawings.
 *
 * Lightweight Charts coordinateToTime / timeToCoordinate only resolve times that
 * exist on the series. Empty space to the right of the last candle still has a
 * logical index (rightOffset). We extrapolate Unix seconds from that logical
 * position using the active timeframe — without inventing candles for SMA/alerts.
 */

export function extrapolateUnixTimeFromLogical(options: {
  logical: number;
  /** Ascending bar open times (Unix seconds). */
  barTimes: readonly number[];
  timeframeSeconds: number;
}): number | null {
  const { logical, barTimes, timeframeSeconds } = options;
  if (
    !Number.isFinite(logical) ||
    !Number.isFinite(timeframeSeconds) ||
    timeframeSeconds <= 0 ||
    barTimes.length === 0
  ) {
    return null;
  }

  const lastIndex = barTimes.length - 1;
  if (logical > lastIndex) {
    return barTimes[lastIndex] + (logical - lastIndex) * timeframeSeconds;
  }
  if (logical < 0) {
    return barTimes[0] + logical * timeframeSeconds;
  }

  const i0 = Math.floor(logical);
  const i1 = Math.min(lastIndex, i0 + 1);
  const t0 = barTimes[i0];
  if (i0 === i1) {
    return t0;
  }
  const frac = logical - i0;
  return t0 + (barTimes[i1] - t0) * frac;
}

export function extrapolateLogicalFromUnixTime(options: {
  time: number;
  barTimes: readonly number[];
  timeframeSeconds: number;
}): number | null {
  const { time, barTimes, timeframeSeconds } = options;
  if (
    !Number.isFinite(time) ||
    !Number.isFinite(timeframeSeconds) ||
    timeframeSeconds <= 0 ||
    barTimes.length === 0
  ) {
    return null;
  }

  const lastIndex = barTimes.length - 1;
  const firstTime = barTimes[0];
  const lastTime = barTimes[lastIndex];

  if (time > lastTime) {
    return lastIndex + (time - lastTime) / timeframeSeconds;
  }
  if (time < firstTime) {
    return (time - firstTime) / timeframeSeconds;
  }

  // Exact or between bars: binary search for surrounding opens.
  let lo = 0;
  let hi = lastIndex;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const midTime = barTimes[mid];
    if (midTime === time) {
      return mid;
    }
    if (midTime < time) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  // hi is last index with time <= target; lo is first with time > target.
  if (hi < 0) {
    return 0;
  }
  if (lo > lastIndex || hi === lastIndex) {
    return lastIndex;
  }
  const t0 = barTimes[hi];
  const t1 = barTimes[lo];
  if (t1 === t0) {
    return hi;
  }
  return hi + (time - t0) / (t1 - t0);
}

/**
 * Prefer native LWC mapping; fall back to logical extrapolation for empty
 * future (or past) pane space.
 */
export function resolveTimeFromCoordinate(options: {
  coordinateX: number;
  nativeTime: number | null;
  logical: number | null;
  barTimes: readonly number[];
  timeframeSeconds: number;
}): number | null {
  if (options.nativeTime != null && Number.isFinite(options.nativeTime)) {
    return options.nativeTime;
  }
  if (options.logical == null || !Number.isFinite(options.logical)) {
    return null;
  }
  return extrapolateUnixTimeFromLogical({
    logical: options.logical,
    barTimes: options.barTimes,
    timeframeSeconds: options.timeframeSeconds,
  });
}

export function resolveCoordinateFromTime(options: {
  time: number;
  nativeCoordinate: number | null;
  barTimes: readonly number[];
  timeframeSeconds: number;
  logicalToCoordinate: (logical: number) => number | null;
}): number | null {
  if (
    options.nativeCoordinate != null &&
    Number.isFinite(options.nativeCoordinate)
  ) {
    return options.nativeCoordinate;
  }
  const logical = extrapolateLogicalFromUnixTime({
    time: options.time,
    barTimes: options.barTimes,
    timeframeSeconds: options.timeframeSeconds,
  });
  if (logical == null) {
    return null;
  }
  const x = options.logicalToCoordinate(logical);
  return x != null && Number.isFinite(x) ? x : null;
}
