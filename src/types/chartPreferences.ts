/**
 * Phase 04 chart appearance preferences.
 * Independent of market data, SMA calculations, and alert rules.
 */

export type CrosshairLineStyle = 'solid' | 'dashed' | 'dotted';
export type DrawingLineStyle = 'solid' | 'dashed' | 'dotted';
export type PriceScaleModePreference = 'normal' | 'percentage' | 'indexedTo100';
export type MarkerSizePreference = 'small' | 'medium' | 'large';

export interface SymbolPreferences {
  upColor: string;
  downColor: string;
  /** Candle body border uses same as body when false (LWC thinBars). */
  thinBars: boolean;
  /** Price axis / OHLC decimal places. null = auto from instrument. */
  pricePrecision: number | null;
}

export interface StatusLinePreferences {
  showTimeframe: boolean;
  showOhlc: boolean;
  showBarChange: boolean;
  showVolume: boolean;
}

export interface ScalesAndLinesPreferences {
  showPriceScale: boolean;
  showCurrentPriceLine: boolean;
  priceScaleMode: PriceScaleModePreference;
  showCrosshair: boolean;
}

export interface CanvasPreferences {
  showVolume: boolean;
  showVerticalGrid: boolean;
  showHorizontalGrid: boolean;
  verticalGridColor: string;
  horizontalGridColor: string;
  crosshairColor: string;
  crosshairStyle: CrosshairLineStyle;
  topMarginPercent: number;
  bottomMarginPercent: number;
  rightOffsetBars: number;
  watermarkOpacity: number;
  backgroundImageOpacity: number;
}

export interface DrawingDefaultPreferences {
  color: string;
  lineWidth: number;
  opacity: number;
  lineStyle: DrawingLineStyle;
}

export interface IndicatorAppearancePreferences {
  /**
   * Master Eye toggle — hides markers and MA lines without disabling alerts.
   */
  showMarkers: boolean;
  showBuyMarkers: boolean;
  showSellMarkers: boolean;
  buyColor: string;
  sellColor: string;
  markerTextColor: string;
  markerSize: MarkerSizePreference;
  ma20Visible: boolean;
  ma20Color: string;
  ma20LineWidth: number;
  ma44Visible: boolean;
  ma44Color: string;
  ma44LineWidth: number;
}

export interface ChartPreferences {
  symbol: SymbolPreferences;
  statusLine: StatusLinePreferences;
  scalesAndLines: ScalesAndLinesPreferences;
  canvas: CanvasPreferences;
  drawings: DrawingDefaultPreferences;
  indicator: IndicatorAppearancePreferences;
}

export type ChartPreferencesDraft = ChartPreferences;

export type ChartPreferencesTabId =
  | 'symbol'
  | 'statusLine'
  | 'scalesAndLines'
  | 'canvas'
  | 'drawings';
