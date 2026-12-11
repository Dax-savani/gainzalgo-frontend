/**
 * Simple Moving Average helpers for the MA 20/44 demonstration strategy.
 * Arithmetic mean of closing prices — not EMA, not proprietary V2 Alpha.
 */

export const SMA_FAST_PERIOD = 20;
export const SMA_SLOW_PERIOD = 44;

/** First crossover evaluation needs slow period + one prior bar. */
export const SMA_MIN_CROSSOVER_CANDLES = SMA_SLOW_PERIOD + 1;

export const MA20_DEFAULT_COLOR = '#FACC15';
export const MA44_DEFAULT_COLOR = '#38BDF8';
export const MA_DEFAULT_LINE_WIDTH = 2;

/**
 * Rolling SMA series aligned 1:1 with `values`.
 * Returns null until `period` consecutive finite samples exist.
 * Invalid (non-finite) closes never fabricate a value for that window.
 */
export function smaSeries(
  values: number[],
  period: number,
): Array<number | null> {
  if (period <= 0) {
    throw new Error('SMA period must be positive.');
  }
  const result: Array<number | null> = Array.from(
    { length: values.length },
    () => null,
  );
  if (values.length < period) {
    return result;
  }

  let sum = 0;
  let validCount = 0;
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (Number.isFinite(value)) {
      sum += value;
      validCount += 1;
    }
    if (i >= period) {
      const leaving = values[i - period];
      if (Number.isFinite(leaving)) {
        sum -= leaving;
        validCount -= 1;
      }
    }
    if (i >= period - 1 && validCount === period) {
      result[i] = sum / period;
    }
  }
  return result;
}

export function lastSma(values: number[], period: number): number | null {
  const series = smaSeries(values, period);
  for (let i = series.length - 1; i >= 0; i -= 1) {
    if (series[i] != null) {
      return series[i];
    }
  }
  return null;
}

export interface MaLinePoint {
  time: number;
  value: number;
}

/**
 * Chart line points from candle closes. Omits warm-up / invalid samples.
 * Includes the current in-progress candle when present (visual only).
 */
export function buildMaLineData(
  candles: ReadonlyArray<{ time: number; close: number }>,
  period: number,
): MaLinePoint[] {
  const closes = candles.map((candle) => candle.close);
  const series = smaSeries(closes, period);
  const points: MaLinePoint[] = [];
  for (let i = 0; i < series.length; i += 1) {
    const value = series[i];
    const time = candles[i]?.time;
    if (value != null && Number.isFinite(time) && Number.isFinite(value)) {
      points.push({ time, value });
    }
  }
  return points;
}
