import type { ChartSeriesType, ChartTimeframe } from '../types/chart';
import { TIMEFRAME_LABELS } from './market';

/** Series types implemented against Lightweight Charts v5 + current candle pipeline. */
export const SUPPORTED_CHART_SERIES: Array<{
  id: ChartSeriesType;
  label: string;
  description: string;
}> = [
  {
    id: 'candles',
    label: 'Candles',
    description:
      'Classic OHLC candlesticks. Green/red bodies show open-to-close direction.',
  },
  {
    id: 'bars',
    label: 'Bars',
    description:
      'OHLC bar chart. Vertical lines show high/low; ticks mark open and close.',
  },
  {
    id: 'area',
    label: 'Area',
    description:
      'Close-price area series. Uses close only for display; alerts and SMA still use full market OHLC.',
  },
];

/** Website chart types not implemented in this assessment build. */
export const UNSUPPORTED_CHART_SERIES_LABELS = [
  'Hollow candles',
  'Hollow up candles',
  'Hollow down candles',
  'Heikin Ashi',
] as const;

export const CHART_OPTIONS_INDICATOR_ID = 'sma_20_44' as const;

export const CHART_OPTIONS_INDICATOR = {
  id: CHART_OPTIONS_INDICATOR_ID,
  label: 'MA 20/44',
  disclosure: 'SMA 20/44 crossover — not GainzAlgo V2 Alpha',
} as const;

/**
 * Timeframes already mapped to Binance Spot intervals in this app.
 * Website-only intervals (1s, 2m, 10m, 45m, 3h, months, …) are omitted.
 */
export const CHART_OPTIONS_TIMEFRAME_GROUPS: Array<{
  label: string;
  options: ChartTimeframe[];
}> = [
  { label: 'MINUTES', options: ['1m', '3m', '5m', '15m', '30m'] },
  { label: 'HOURS', options: ['1h', '2h', '4h'] },
  { label: 'DAYS', options: ['1d'] },
  { label: 'WEEKS', options: ['1w'] },
];

export const WEBSITE_TIMEFRAMES_OMITTED = [
  '1s',
  '2m',
  '10m',
  '45m',
  '3h',
  '1M',
  '3M',
  '6M',
  '12M',
] as const;

export function timeframeOptionLabel(tf: ChartTimeframe): string {
  return TIMEFRAME_LABELS[tf];
}

export function isSupportedChartSeries(value: string): value is ChartSeriesType {
  return SUPPORTED_CHART_SERIES.some((item) => item.id === value);
}
