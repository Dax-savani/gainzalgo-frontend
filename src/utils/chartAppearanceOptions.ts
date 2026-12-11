import type { ChartPreferences } from '../types/chartPreferences';

const LINE_STYLE_MAP = {
  solid: 0,
  dotted: 1,
  dashed: 2,
  largeDashed: 3,
  sparseDotted: 4,
} as const;

const PRICE_SCALE_MODE_MAP = {
  normal: 0,
  logarithmic: 1,
  percentage: 2,
  indexedTo100: 3,
} as const;

/**
 * Bridge-safe appearance payload derived from validated preferences.
 * Consumed by chartHtml applyAppearance without remounting the WebView.
 */
export function buildChartAppearancePayload(preferences: ChartPreferences) {
  const { symbol, scalesAndLines, canvas, indicator } = preferences;
  const crosshairStyle = LINE_STYLE_MAP[canvas.crosshairStyle] ?? LINE_STYLE_MAP.dashed;
  const priceScaleMode =
    PRICE_SCALE_MODE_MAP[scalesAndLines.priceScaleMode] ?? PRICE_SCALE_MODE_MAP.normal;

  const precision =
    symbol.pricePrecision == null
      ? undefined
      : {
          type: 'price' as const,
          precision: symbol.pricePrecision,
          minMove: Number((10 ** -symbol.pricePrecision).toFixed(symbol.pricePrecision)),
        };

  return {
    candles: {
      upColor: symbol.upColor,
      downColor: symbol.downColor,
      borderUpColor: symbol.upColor,
      borderDownColor: symbol.downColor,
      wickUpColor: symbol.upColor,
      wickDownColor: symbol.downColor,
      thinBars: symbol.thinBars,
      priceFormat: precision,
    },
    volumeVisible: canvas.showVolume,
    grid: {
      vertLines: {
        visible: canvas.showVerticalGrid,
        color: canvas.verticalGridColor,
      },
      horzLines: {
        visible: canvas.showHorizontalGrid,
        color: canvas.horizontalGridColor,
      },
    },
    crosshair: {
      visible: scalesAndLines.showCrosshair,
      vertLine: {
        color: canvas.crosshairColor,
        style: crosshairStyle,
        visible: scalesAndLines.showCrosshair,
      },
      horzLine: {
        color: canvas.crosshairColor,
        style: crosshairStyle,
        visible: scalesAndLines.showCrosshair,
      },
    },
    rightPriceScale: {
      visible: scalesAndLines.showPriceScale,
      borderVisible: scalesAndLines.showPriceScale,
      mode: priceScaleMode,
      scaleMargins: {
        top: canvas.topMarginPercent / 100,
        bottom: canvas.bottomMarginPercent / 100,
      },
    },
    timeScale: {
      rightOffset: canvas.rightOffsetBars,
    },
    lastValueVisible: scalesAndLines.showCurrentPriceLine,
    priceLineVisible: scalesAndLines.showCurrentPriceLine,
    signals: {
      visible: indicator.showMarkers,
      showBuy: indicator.showBuyMarkers,
      showSell: indicator.showSellMarkers,
      buyColor: indicator.buyColor,
      sellColor: indicator.sellColor,
      textColor: indicator.markerTextColor,
      size: indicator.markerSize,
    },
    ma20: {
      visible: indicator.showMarkers && indicator.ma20Visible,
      color: indicator.ma20Color,
      lineWidth: indicator.ma20LineWidth,
    },
    ma44: {
      visible: indicator.showMarkers && indicator.ma44Visible,
      color: indicator.ma44Color,
      lineWidth: indicator.ma44LineWidth,
    },
    backgroundImageOpacity: canvas.backgroundImageOpacity,
  };
}

export type ChartAppearancePayload = ReturnType<typeof buildChartAppearancePayload>;
