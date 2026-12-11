import { DEFAULT_CHART_PREFERENCES } from '../constants/chartPreferencesDefaults';
import type {
  CanvasPreferences,
  ChartPreferences,
  CrosshairLineStyle,
  DrawingDefaultPreferences,
  DrawingLineStyle,
  IndicatorAppearancePreferences,
  MarkerSizePreference,
  PriceScaleModePreference,
  ScalesAndLinesPreferences,
  StatusLinePreferences,
  SymbolPreferences,
} from '../types/chartPreferences';

const HEX_COLOR_RE = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function normalizeHexColor(value: string): string {
  const trimmed = value.trim();
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return trimmed.toUpperCase();
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asHex(value: unknown, fallback: string): string {
  if (!isValidHexColor(value)) {
    return fallback;
  }
  return normalizeHexColor(value);
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

const CROSSHAIR_STYLES: CrosshairLineStyle[] = ['solid', 'dashed', 'dotted'];
const LINE_STYLES: DrawingLineStyle[] = ['solid', 'dashed', 'dotted'];
const SCALE_MODES: PriceScaleModePreference[] = [
  'normal',
  'percentage',
  'indexedTo100',
];
const MARKER_SIZES: MarkerSizePreference[] = ['small', 'medium', 'large'];

function asEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function validateSymbolPreferences(
  raw: unknown,
  fallback: SymbolPreferences = DEFAULT_CHART_PREFERENCES.symbol,
): SymbolPreferences {
  if (!isRecord(raw)) {
    return { ...fallback };
  }
  const precisionRaw = raw.pricePrecision;
  let pricePrecision: number | null = fallback.pricePrecision;
  if (precisionRaw === null) {
    pricePrecision = null;
  } else if (typeof precisionRaw === 'number' && Number.isInteger(precisionRaw)) {
    pricePrecision = clamp(precisionRaw, 0, 8);
  }

  return {
    upColor: asHex(raw.upColor, fallback.upColor),
    downColor: asHex(raw.downColor, fallback.downColor),
    thinBars: asBoolean(raw.thinBars, fallback.thinBars),
    pricePrecision,
  };
}

export function validateStatusLinePreferences(
  raw: unknown,
  fallback: StatusLinePreferences = DEFAULT_CHART_PREFERENCES.statusLine,
): StatusLinePreferences {
  if (!isRecord(raw)) {
    return { ...fallback };
  }
  return {
    showTimeframe: asBoolean(raw.showTimeframe, fallback.showTimeframe),
    showOhlc: asBoolean(raw.showOhlc, fallback.showOhlc),
    showBarChange: asBoolean(raw.showBarChange, fallback.showBarChange),
    showVolume: asBoolean(raw.showVolume, fallback.showVolume),
  };
}

export function validateScalesAndLinesPreferences(
  raw: unknown,
  fallback: ScalesAndLinesPreferences = DEFAULT_CHART_PREFERENCES.scalesAndLines,
): ScalesAndLinesPreferences {
  if (!isRecord(raw)) {
    return { ...fallback };
  }
  return {
    showPriceScale: asBoolean(raw.showPriceScale, fallback.showPriceScale),
    showCurrentPriceLine: asBoolean(
      raw.showCurrentPriceLine,
      fallback.showCurrentPriceLine,
    ),
    priceScaleMode: asEnum(raw.priceScaleMode, SCALE_MODES, fallback.priceScaleMode),
    showCrosshair: asBoolean(raw.showCrosshair, fallback.showCrosshair),
  };
}

export function validateCanvasPreferences(
  raw: unknown,
  fallback: CanvasPreferences = DEFAULT_CHART_PREFERENCES.canvas,
): CanvasPreferences {
  if (!isRecord(raw)) {
    return { ...fallback };
  }

  let top = clamp(
    asNumber(raw.topMarginPercent, fallback.topMarginPercent),
    0,
    80,
  );
  let bottom = clamp(
    asNumber(raw.bottomMarginPercent, fallback.bottomMarginPercent),
    0,
    80,
  );
  if (top + bottom > 90) {
    const scale = 90 / (top + bottom);
    top = Math.floor(top * scale);
    bottom = Math.floor(bottom * scale);
  }

  return {
    showVolume: asBoolean(raw.showVolume, fallback.showVolume),
    showVerticalGrid: asBoolean(raw.showVerticalGrid, fallback.showVerticalGrid),
    showHorizontalGrid: asBoolean(
      raw.showHorizontalGrid,
      fallback.showHorizontalGrid,
    ),
    verticalGridColor: asHex(raw.verticalGridColor, fallback.verticalGridColor),
    horizontalGridColor: asHex(
      raw.horizontalGridColor,
      fallback.horizontalGridColor,
    ),
    crosshairColor: asHex(raw.crosshairColor, fallback.crosshairColor),
    crosshairStyle: asEnum(
      raw.crosshairStyle,
      CROSSHAIR_STYLES,
      fallback.crosshairStyle,
    ),
    topMarginPercent: top,
    bottomMarginPercent: bottom,
    rightOffsetBars: clamp(
      Math.round(asNumber(raw.rightOffsetBars, fallback.rightOffsetBars)),
      0,
      50,
    ),
    watermarkOpacity: clamp(
      asNumber(raw.watermarkOpacity, fallback.watermarkOpacity),
      0,
      1,
    ),
    backgroundImageOpacity: clamp(
      asNumber(raw.backgroundImageOpacity, fallback.backgroundImageOpacity),
      0.2,
      1,
    ),
  };
}

export function validateDrawingDefaultPreferences(
  raw: unknown,
  fallback: DrawingDefaultPreferences = DEFAULT_CHART_PREFERENCES.drawings,
): DrawingDefaultPreferences {
  if (!isRecord(raw)) {
    return { ...fallback };
  }
  return {
    color: asHex(raw.color, fallback.color),
    lineWidth: clamp(Math.round(asNumber(raw.lineWidth, fallback.lineWidth)), 1, 4),
    opacity: clamp(asNumber(raw.opacity, fallback.opacity), 0.1, 1),
    lineStyle: asEnum(raw.lineStyle, LINE_STYLES, fallback.lineStyle),
  };
}

export function validateIndicatorAppearancePreferences(
  raw: unknown,
  fallback: IndicatorAppearancePreferences = DEFAULT_CHART_PREFERENCES.indicator,
): IndicatorAppearancePreferences {
  if (!isRecord(raw)) {
    return { ...fallback };
  }
  return {
    showMarkers: asBoolean(raw.showMarkers, fallback.showMarkers),
    showBuyMarkers: asBoolean(raw.showBuyMarkers, fallback.showBuyMarkers),
    showSellMarkers: asBoolean(raw.showSellMarkers, fallback.showSellMarkers),
    buyColor: asHex(raw.buyColor, fallback.buyColor),
    sellColor: asHex(raw.sellColor, fallback.sellColor),
    markerTextColor: asHex(raw.markerTextColor, fallback.markerTextColor),
    markerSize: asEnum(raw.markerSize, MARKER_SIZES, fallback.markerSize),
    ma20Visible: asBoolean(raw.ma20Visible, fallback.ma20Visible),
    ma20Color: asHex(raw.ma20Color, fallback.ma20Color),
    ma20LineWidth: clamp(
      Math.round(asNumber(raw.ma20LineWidth, fallback.ma20LineWidth)),
      1,
      4,
    ),
    ma44Visible: asBoolean(raw.ma44Visible, fallback.ma44Visible),
    ma44Color: asHex(raw.ma44Color, fallback.ma44Color),
    ma44LineWidth: clamp(
      Math.round(asNumber(raw.ma44LineWidth, fallback.ma44LineWidth)),
      1,
      4,
    ),
  };
}

export function validateChartPreferences(raw: unknown): ChartPreferences {
  const base = cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
  if (!isRecord(raw)) {
    return base;
  }
  return {
    symbol: validateSymbolPreferences(raw.symbol, base.symbol),
    statusLine: validateStatusLinePreferences(raw.statusLine, base.statusLine),
    scalesAndLines: validateScalesAndLinesPreferences(
      raw.scalesAndLines,
      base.scalesAndLines,
    ),
    canvas: validateCanvasPreferences(raw.canvas, base.canvas),
    drawings: validateDrawingDefaultPreferences(raw.drawings, base.drawings),
    indicator: validateIndicatorAppearancePreferences(raw.indicator, base.indicator),
  };
}

export function cloneChartPreferences(
  preferences: ChartPreferences,
): ChartPreferences {
  return {
    symbol: { ...preferences.symbol },
    statusLine: { ...preferences.statusLine },
    scalesAndLines: { ...preferences.scalesAndLines },
    canvas: { ...preferences.canvas },
    drawings: { ...preferences.drawings },
    indicator: { ...preferences.indicator },
  };
}

export function chartPreferencesEqual(
  a: ChartPreferences,
  b: ChartPreferences,
): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
