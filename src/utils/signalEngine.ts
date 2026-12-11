import type { Candle, Timeframe } from '../types/market';
import {
  DEMO_STRATEGY_ID,
  DEMO_STRATEGY_LABEL,
  type AlertSignalFilter,
  type ChartSignalMarker,
  type DemoSignal,
  type SignalSide,
} from '../types/signals';
import {
  SMA_FAST_PERIOD,
  SMA_MIN_CROSSOVER_CANDLES,
  SMA_SLOW_PERIOD,
  smaSeries,
} from './sma';

export const DEMO_FAST_SMA = SMA_FAST_PERIOD;
export const DEMO_SLOW_SMA = SMA_SLOW_PERIOD;

export interface SignalEngine {
  id: typeof DEMO_STRATEGY_ID;
  label: typeof DEMO_STRATEGY_LABEL;
  detectSignals(candles: Candle[], timeframe: Timeframe): DemoSignal[];
}

function closes(candles: Candle[]): number[] {
  return candles.map((candle) => candle.close);
}

function matchesFilter(side: SignalSide, filter: AlertSignalFilter): boolean {
  if (filter === 'both') {
    return true;
  }
  return filter === side;
}

/**
 * SMA 20/44 crossover engine (completed candles only).
 * BUY: prior MA20 <= prior MA44 AND current MA20 > current MA44.
 * SELL: prior MA20 >= prior MA44 AND current MA20 < current MA44.
 * Equal averages alone never fire. First evaluation needs ≥45 closed bars.
 */
export function detectSmaCrossovers(
  candles: Candle[],
  timeframe: Timeframe,
  options?: {
    fastPeriod?: number;
    slowPeriod?: number;
    symbol?: string;
    nowMs?: number;
  },
): DemoSignal[] {
  const fastPeriod = options?.fastPeriod ?? DEMO_FAST_SMA;
  const slowPeriod = options?.slowPeriod ?? DEMO_SLOW_SMA;
  const symbol = options?.symbol ?? 'BTCUSDT';
  const nowMs = options?.nowMs ?? Date.now();
  const minBars = Math.max(slowPeriod + 1, SMA_MIN_CROSSOVER_CANDLES);

  if (candles.length < minBars) {
    return [];
  }

  const values = closes(candles);
  const fast = smaSeries(values, fastPeriod);
  const slow = smaSeries(values, slowPeriod);
  const signals: DemoSignal[] = [];

  for (let i = 1; i < candles.length; i += 1) {
    const prevFast = fast[i - 1];
    const prevSlow = slow[i - 1];
    const currFast = fast[i];
    const currSlow = slow[i];
    if (
      prevFast == null ||
      prevSlow == null ||
      currFast == null ||
      currSlow == null
    ) {
      continue;
    }

    let side: SignalSide | null = null;
    if (prevFast <= prevSlow && currFast > currSlow) {
      side = 'buy';
    } else if (prevFast >= prevSlow && currFast < currSlow) {
      side = 'sell';
    }
    if (!side) {
      continue;
    }

    signals.push({
      side,
      symbol,
      timeframe,
      strategyId: DEMO_STRATEGY_ID,
      strategyLabel: DEMO_STRATEGY_LABEL,
      candleTime: candles[i].time,
      signalPrice: candles[i].close,
      generatedAt: nowMs,
      isDemoStrategy: true,
    });
  }

  return signals;
}

export function filterSignalsBySide(
  signals: DemoSignal[],
  filter: AlertSignalFilter,
): DemoSignal[] {
  return signals.filter((signal) => matchesFilter(signal.side, filter));
}

export function latestClosedCandleSignal(
  candles: Candle[],
  timeframe: Timeframe,
): DemoSignal | null {
  const closed = candles.filter((candle) => candle.isClosed !== false);
  const signals = detectSmaCrossovers(closed, timeframe);
  return signals.length > 0 ? signals[signals.length - 1] : null;
}

/**
 * Chart BUY/SELL markers from the candle series the chart is showing.
 * Callers must pass Replay-visible candles during Replay (not live finals).
 * Open / incomplete tips are excluded — same gate as alert evaluation.
 */
export function buildChartSignalMarkers(
  candles: Candle[],
  timeframe: Timeframe,
): ChartSignalMarker[] {
  const closed = candles.filter((candle) => candle.isClosed !== false);
  return detectSmaCrossovers(closed, timeframe).map((signal) => ({
    time: signal.candleTime,
    side: signal.side,
    text: signal.side === 'buy' ? 'BUY' : 'SELL',
    price: signal.signalPrice,
  }));
}

export const demoSmaSignalEngine: SignalEngine = {
  id: DEMO_STRATEGY_ID,
  label: DEMO_STRATEGY_LABEL,
  detectSignals(candles, timeframe) {
    const closed = candles.filter((candle) => candle.isClosed !== false);
    return detectSmaCrossovers(closed, timeframe);
  },
};
