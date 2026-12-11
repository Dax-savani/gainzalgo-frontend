import type { ChartPreferences } from '../types/chartPreferences';
import {
  MA20_DEFAULT_COLOR,
  MA44_DEFAULT_COLOR,
  MA_DEFAULT_LINE_WIDTH,
} from '../utils/sma';
import { chartAppearance } from './chartAppearance';
import { chartColors } from './theme';

/**
 * Verified GainzAlgo-aligned defaults for Phase 04 settings.
 * Crypto-only: no Extended hours / USD conversion.
 */
export const DEFAULT_CHART_PREFERENCES: ChartPreferences = {
  symbol: {
    upColor: chartAppearance.bullishCandle,
    downColor: chartAppearance.bearishCandle,
    thinBars: false,
    pricePrecision: null,
  },
  statusLine: {
    showTimeframe: true,
    showOhlc: true,
    showBarChange: true,
    showVolume: false,
  },
  scalesAndLines: {
    showPriceScale: true,
    showCurrentPriceLine: true,
    priceScaleMode: 'normal',
    showCrosshair: true,
  },
  canvas: {
    showVolume: true,
    showVerticalGrid: true,
    showHorizontalGrid: true,
    verticalGridColor: chartAppearance.gridlines,
    horizontalGridColor: chartAppearance.gridlines,
    crosshairColor: chartAppearance.crosshair,
    crosshairStyle: 'dashed',
    topMarginPercent: Math.round(chartAppearance.scaleMargins.top * 100),
    bottomMarginPercent: Math.round(chartAppearance.scaleMargins.bottom * 100),
    rightOffsetBars: chartAppearance.rightOffsetBars,
    watermarkOpacity: chartAppearance.watermark.opacity,
    backgroundImageOpacity: chartAppearance.backgroundOpacity,
  },
  drawings: {
    color: '#FFFFFF',
    lineWidth: 2,
    opacity: 1,
    lineStyle: 'solid',
  },
  indicator: {
    showMarkers: true,
    showBuyMarkers: true,
    showSellMarkers: true,
    buyColor: chartAppearance.signalBuy,
    sellColor: chartAppearance.signalSell,
    markerTextColor: chartAppearance.signalLabel,
    markerSize: 'large',
    ma20Visible: true,
    ma20Color: MA20_DEFAULT_COLOR,
    ma20LineWidth: MA_DEFAULT_LINE_WIDTH,
    ma44Visible: true,
    ma44Color: MA44_DEFAULT_COLOR,
    ma44LineWidth: MA_DEFAULT_LINE_WIDTH,
  },
};

export const CHART_PREFERENCES_STORAGE_KEY = '@gainzalgo/chart_preferences_v1';
export const CHART_PREFERENCES_VERSION = 1 as const;

/**
 * Palette swatches for lightweight color pickers (validated hex).
 * Official GainzAlgo colors appear once — do not re-append them as literals
 * (that previously caused React duplicate-key warnings for #2EE6A8 / #FF4D6D).
 */
export const COLOR_PALETTE_SWATCHES = [
  chartColors.upCandle, // #2EE6A8
  chartColors.downCandle, // #FF4D6D
  chartColors.buyMarker, // #1BFF29
  chartColors.sellMarker, // #FF0000
  MA20_DEFAULT_COLOR, // #FACC15
  MA44_DEFAULT_COLOR, // #38BDF8
  '#FFFFFF',
  '#000000',
  '#53F445', // primary accent
  '#00B822', // brand green
  '#758696',
  '#2A2E39',
  '#F7931A',
] as const;
