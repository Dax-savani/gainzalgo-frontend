import type { Timeframe } from './market';

export type SignalSide = 'buy' | 'sell';

export type AlertSignalFilter = 'both' | 'buy' | 'sell';

/** Canonical active strategy for chart markers, alerts, and payloads. */
export const DEMO_STRATEGY_ID = 'sma_20_44' as const;

/** Legacy EMA strategy ID — migration / backend compatibility only. */
export const LEGACY_EMA_STRATEGY_ID = 'demo-ema-9-21' as const;

/** Compact UI label shown in toolbars and alert fields. */
export const DEMO_STRATEGY_LABEL = 'MA 20/44' as const;

/** Webhook / Discord strategy label (explicit SMA wording). */
export const DEMO_STRATEGY_WEBHOOK_LABEL = 'SMA 20/44' as const;

/** Short About / assessment disclosure — not proprietary V2 Alpha. */
export const DEMO_STRATEGY_DISCLOSURE =
  'Demo crossover indicator using completed candles. Not GainzAlgo V2 Alpha.' as const;

export type DemoStrategyId =
  | typeof DEMO_STRATEGY_ID
  | typeof LEGACY_EMA_STRATEGY_ID;

export interface DemoSignal {
  side: SignalSide;
  symbol: string;
  timeframe: Timeframe;
  strategyId: typeof DEMO_STRATEGY_ID;
  strategyLabel: typeof DEMO_STRATEGY_LABEL;
  /** Completed candle open time (Unix seconds). */
  candleTime: number;
  signalPrice: number;
  generatedAt: number;
  isDemoStrategy: true;
}

export interface ChartSignalMarker {
  time: number;
  side: SignalSide;
  text: string;
  /** Optional price for callout anchoring (defaults to candle close). */
  price?: number;
}
