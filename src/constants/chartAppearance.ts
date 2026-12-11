/**
 * Centralized chart appearance defaults (Phase 02 wiring).
 */
import { chartColors, colors } from './theme';

export const chartAppearance = {
  background: chartColors.background,
  /**
   * Fully transparent canvas so the in-WebView CSS background texture
   * (and optional native fallback) remains visible. Android WebViews often
   * fail to composite over a native ImageBackground.
   */
  canvasBackground: 'rgba(0, 0, 0, 0)',
  bullishCandle: chartColors.upCandle,
  bearishCandle: chartColors.downCandle,
  gridlines: chartColors.grid,
  crosshair: chartColors.crosshair,
  /** Lightweight Charts line style: 0 Solid, 1 Dotted, 2 Dashed, 3 LargeDashed */
  crosshairStyle: 2,
  scaleMargins: {
    top: 0.2,
    bottom: 0.1,
  },
  /** Volume histogram sits independently in the lower band. */
  volumeScaleMargins: {
    top: 0.85,
    bottom: 0,
  },
  rightOffsetBars: 8,
  priceScaleId: 'right' as const,
  priceSpacing: 'linear' as const,
  volumeEnabled: true,
  textColor: colors.textMuted,
  borderColor: colors.controlBorder,
  signalBuy: chartColors.buyMarker,
  signalSell: chartColors.sellMarker,
  signalLabel: chartColors.signalLabel,
  backgroundImageUrls: {
    webp: 'https://gainzalgo.com/charts/bg-default.webp',
    jpg: 'https://gainzalgo.com/charts/bg-default.jpg',
  },
  backgroundFit: 'cover' as const,
  backgroundOpacity: 1,
  backgroundBlur: false,
  watermark: {
    left: 16,
    // Matches verified website bottomOffset — clears time axis; Replay toolbar
    // sits outside the chart surface so Live and Replay share this inset.
    bottom: 46,
    opacity: 1,
  },
} as const;

export type ChartAppearance = typeof chartAppearance;
