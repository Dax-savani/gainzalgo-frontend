import type { Candle, MarketConnectionStatus, Timeframe } from './market';
import type { ChartSignalMarker } from './signals';

/** All Binance-backed intervals exposed by this assessment app. */
export const CHART_TIMEFRAMES = [
  '1m',
  '3m',
  '5m',
  '15m',
  '30m',
  '1h',
  '2h',
  '4h',
  '1d',
  '1w',
] as const;

export type ChartTimeframe = (typeof CHART_TIMEFRAMES)[number];

export function isChartTimeframe(value: string): value is ChartTimeframe {
  return (CHART_TIMEFRAMES as readonly string[]).includes(value);
}

/** Display series supported by Lightweight Charts + current market OHLC pipeline. */
export const CHART_SERIES_TYPES = ['candles', 'bars', 'area'] as const;

export type ChartSeriesType = (typeof CHART_SERIES_TYPES)[number];

export type ChartDataMode = 'live' | 'replay';

/** Compact UI connection chip states for the chart chrome. */
export type MarketUiStatus =
  | 'loading'
  | 'connecting'
  | 'live'
  | 'stale'
  | 'reconnecting'
  | 'disconnected'
  | 'unavailable'
  | 'replay';

export interface CandleStats {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  change: number;
  changePercent: number;
  time: number;
}

/**
 * How setData should adjust the visible logical range.
 * - reset: show the latest window of the new series (Replay start / exit / TF load)
 * - follow: keep the latest bar visible without resetting user zoom width
 * - preserve: never touch the time scale (default for non-structural updates)
 */
export type ChartDataViewMode = 'reset' | 'follow' | 'preserve';

/** Appearance payload applied incrementally without remounting the WebView. */
export type ChartAppearanceBridgePayload = {
  candles: {
    upColor: string;
    downColor: string;
    borderUpColor: string;
    borderDownColor: string;
    wickUpColor: string;
    wickDownColor: string;
    thinBars: boolean;
    priceFormat?: {
      type: 'price';
      precision: number;
      minMove: number;
    };
  };
  volumeVisible: boolean;
  grid: {
    vertLines: { visible: boolean; color: string };
    horzLines: { visible: boolean; color: string };
  };
  crosshair: {
    visible: boolean;
    vertLine: { color: string; style: number; visible: boolean };
    horzLine: { color: string; style: number; visible: boolean };
  };
  rightPriceScale: {
    visible: boolean;
    borderVisible: boolean;
    mode: number;
    scaleMargins: { top: number; bottom: number };
  };
  timeScale: { rightOffset: number };
  lastValueVisible: boolean;
  priceLineVisible: boolean;
  signals: {
    visible: boolean;
    showBuy: boolean;
    showSell: boolean;
    buyColor: string;
    sellColor: string;
    textColor: string;
    size: 'small' | 'medium' | 'large';
  };
  ma20: {
    visible: boolean;
    color: string;
    lineWidth: number;
  };
  ma44: {
    visible: boolean;
    color: string;
    lineWidth: number;
  };
  backgroundImageOpacity: number;
};

export type ChartMaLinePoint = { time: number; value: number };

export type ChartMaSeriesPayload = {
  ma20: ChartMaLinePoint[];
  ma44: ChartMaLinePoint[];
};

/**
 * Drawing payload for the WebView SVG overlay renderer.
 * Typed loosely so Phase 04B tools can pass tool-specific anchors;
 * the WebView validates fields per drawing type at render time.
 */
export type ChartDrawingBridgeItem = {
  id: string;
  type: string;
  color: string;
  lineWidth: number;
  lineStyle: number;
  opacity: number;
  [key: string]: unknown;
};

/** React Native → WebView */
export type ChartBridgeOutboundMessage =
  | {
      type: 'setData';
      candles: Candle[];
      timeframe: Timeframe;
      view?: ChartDataViewMode;
    }
  | { type: 'updateCandle'; candle: Candle }
  | { type: 'appendCandle'; candle: Candle }
  | { type: 'reset' }
  | { type: 'resize'; width: number; height: number }
  | { type: 'setSelectionMarker'; time: number | null }
  | { type: 'setSignalMarkers'; markers: ChartSignalMarker[] }
  | { type: 'setMaSeries'; series: ChartMaSeriesPayload }
  | { type: 'setChartType'; chartType: ChartSeriesType }
  | { type: 'applyAppearance'; appearance: ChartAppearanceBridgePayload }
  | { type: 'setDrawings'; drawings: ChartDrawingBridgeItem[] }
  | {
      type: 'setDrawingSelection';
      selectedId: string | null;
      preview: ChartDrawingBridgeItem | null;
    }
  | { type: 'hitTestDrawing'; time: number | null; price: number | null }
  | {
      type: 'setDrawingMode';
      mode:
        | 'idle'
        | 'freehand'
        | 'erasing'
        | 'placing'
        | 'selected'
        | 'editing';
    }
  | {
      type: 'setCursorMode';
      mode: 'cursor' | 'dot' | 'arrow';
    }
  | { type: 'resetPriceScale' };

/** WebView → React Native */
export type ChartBridgeInboundMessage =
  | { type: 'ready' }
  | { type: 'candleSelect'; time: number | null; candle: Candle | null }
  | {
      type: 'chartClick';
      time: number | null;
      price: number | null;
      candle: Candle | null;
    }
  | {
      type: 'drawingHit';
      id: string | null;
      time: number | null;
      price: number | null;
    }
  | {
      type: 'freehandPoint';
      time: number | null;
      price: number | null;
      phase: 'start' | 'move' | 'end';
    }
  | {
      type: 'drawingPointer';
      phase: 'start' | 'move' | 'end' | 'cancel';
      time: number | null;
      price: number | null;
      target: 'empty' | 'body' | 'handle';
      drawingId: string | null;
      handleIndex: 0 | 1 | null;
      /** True when the pointer moved beyond tap slop during this gesture. */
      moved: boolean;
    }
  | {
      type: 'crosshairMove';
      time: number | null;
      price: number | null;
      candle: Candle | null;
    }
  | {
      type: 'drawingsRenderStatus';
      unresolved: number;
      rendered: number;
      total: number;
    }
  | { type: 'error'; message: string };

export interface TradingChartHandle {
  setData: (candles: Candle[], view?: ChartDataViewMode) => void;
  updateCandle: (candle: Candle) => void;
  appendCandle: (candle: Candle) => void;
  reset: () => void;
  setSelectionMarker: (time: number | null) => void;
  setSignalMarkers: (markers: ChartSignalMarker[]) => void;
  setMaSeries: (series: ChartMaSeriesPayload) => void;
  setChartType: (chartType: ChartSeriesType) => void;
  applyAppearance: (appearance: ChartAppearanceBridgePayload) => void;
  setDrawings: (drawings: ChartDrawingBridgeItem[]) => void;
  setDrawingSelection: (
    selectedId: string | null,
    preview: ChartDrawingBridgeItem | null,
  ) => void;
  hitTestDrawing: (time: number | null, price: number | null) => void;
  setDrawingMode: (
    mode:
      | 'idle'
      | 'freehand'
      | 'erasing'
      | 'placing'
      | 'selected'
      | 'editing',
  ) => void;
  setCursorMode: (mode: 'cursor' | 'dot' | 'arrow') => void;
  /** Re-enable price-scale autoScale after manual zoom. */
  resetPriceScale: () => void;
}

export function toMarketUiStatus(
  status: MarketConnectionStatus,
  options: {
    isLoading: boolean;
    hasFreshLiveEvent: boolean;
    hasError: boolean;
    hasCandles: boolean;
  },
): MarketUiStatus {
  if (options.isLoading) {
    return 'loading';
  }
  if (options.hasError && !options.hasCandles) {
    return 'unavailable';
  }
  if (status === 'reconnecting') {
    return 'reconnecting';
  }
  if (status === 'connecting') {
    return 'connecting';
  }
  if (status === 'connected' && options.hasFreshLiveEvent) {
    return 'live';
  }
  if (status === 'connected' && options.hasCandles) {
    // Socket is up but no fresh live event — do not claim LIVE.
    return 'stale';
  }
  if (status === 'connected') {
    return 'connecting';
  }
  if (status === 'error' || status === 'disconnected' || status === 'idle') {
    return options.hasCandles ? 'disconnected' : 'unavailable';
  }
  return 'unavailable';
}
