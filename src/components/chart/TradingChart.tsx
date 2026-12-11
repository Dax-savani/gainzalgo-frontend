import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { chartBackgroundAsset } from '../../constants/chartBackgroundAsset';
import { chartAppearance } from '../../constants/chartAppearance';
import { colors, spacing, typography } from '../../constants/theme';
import type {
  ChartDataViewMode,
  MarketUiStatus,
  TradingChartHandle,
} from '../../types/chart';
import type { Candle, Timeframe } from '../../types/market';
import { ChartWebView } from './ChartWebView';

interface TradingChartProps {
  candles: Candle[];
  timeframe: Timeframe;
  uiStatus: MarketUiStatus;
  errorMessage?: string | null;
  onRetry?: () => void;
  onCrosshairCandle?: (candle: Candle | null) => void;
  onCrosshairPoint?: (payload: {
    time: number | null;
    price: number | null;
  }) => void;
  onSelectedCandle?: (candle: Candle | null) => void;
  onChartClick?: (payload: {
    time: number | null;
    price: number | null;
    candle: Candle | null;
  }) => void;
  onDrawingHit?: (payload: {
    id: string | null;
    time: number | null;
    price: number | null;
  }) => void;
  onFreehandPoint?: (payload: {
    time: number | null;
    price: number | null;
    phase: 'start' | 'move' | 'end';
  }) => void;
  onDrawingPointer?: (payload: {
    phase: 'start' | 'move' | 'end' | 'cancel';
    time: number | null;
    price: number | null;
    target: 'empty' | 'body' | 'handle';
    drawingId: string | null;
    handleIndex: 0 | 1 | null;
    moved: boolean;
  }) => void;
  onDrawingsRenderStatus?: (payload: {
    unresolved: number;
    rendered: number;
    total: number;
  }) => void;
  onHandleChange?: (handle: TradingChartHandle | null) => void;
  /** Native fallback texture opacity (WebView CSS texture remains primary). */
  backgroundOpacity?: number;
  children?: ReactNode;
}

export const TradingChart = forwardRef<TradingChartHandle, TradingChartProps>(
  function TradingChart(
    {
      candles,
      timeframe,
      uiStatus,
      errorMessage,
      onRetry,
      onCrosshairCandle,
      onCrosshairPoint,
      onSelectedCandle,
      onChartClick,
      onDrawingHit,
      onFreehandPoint,
      onDrawingPointer,
      onDrawingsRenderStatus,
      onHandleChange,
      backgroundOpacity = chartAppearance.backgroundOpacity,
      children,
    },
    ref,
  ) {
    const chartRef = useRef<TradingChartHandle>(null);
    const [chartError, setChartError] = useState<string | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        setData: (next, view?: ChartDataViewMode) =>
          chartRef.current?.setData(next, view),
        updateCandle: (candle) => chartRef.current?.updateCandle(candle),
        appendCandle: (candle) => chartRef.current?.appendCandle(candle),
        reset: () => chartRef.current?.reset(),
        setSelectionMarker: (time) => chartRef.current?.setSelectionMarker(time),
        setSignalMarkers: (markers) =>
          chartRef.current?.setSignalMarkers(markers),
        setMaSeries: (series) => chartRef.current?.setMaSeries(series),
        setChartType: (chartType) => chartRef.current?.setChartType(chartType),
        applyAppearance: (appearance) =>
          chartRef.current?.applyAppearance(appearance),
        setDrawings: (drawings) => chartRef.current?.setDrawings(drawings),
        setDrawingSelection: (selectedId, preview) =>
          chartRef.current?.setDrawingSelection(selectedId, preview),
        hitTestDrawing: (time, price) =>
          chartRef.current?.hitTestDrawing(time, price),
        setDrawingMode: (mode) => chartRef.current?.setDrawingMode(mode),
        setCursorMode: (mode) => chartRef.current?.setCursorMode(mode),
        resetPriceScale: () => chartRef.current?.resetPriceScale(),
      }),
      [],
    );

    useEffect(() => {
      onHandleChange?.(chartRef.current);
      return () => onHandleChange?.(null);
    }, [onHandleChange]);

    const handleError = useCallback((message: string) => {
      setChartError(message);
    }, []);

    const handleReady = useCallback(() => {
      setChartError(null);
      onHandleChange?.(chartRef.current);
    }, [onHandleChange]);

    const showLoadingOverlay =
      (uiStatus === 'loading' || uiStatus === 'connecting') && candles.length === 0;

    return (
      <View style={styles.root}>
        {/*
          Native texture fallback behind the WebView. Prefer View + Image over
          deprecated ImageBackground. Primary Android texture remains the
          WebView CSS data-URI (canvas stays transparent).
        */}
        <View
          style={[styles.background, { opacity: backgroundOpacity }]}
          pointerEvents="none"
        >
          <Image
            source={chartBackgroundAsset}
            style={styles.backgroundImage}
            resizeMode={chartAppearance.backgroundFit}
            accessibilityIgnoresInvertColors
          />
        </View>
        <View style={styles.chartLayer}>
          <ChartWebView
            ref={chartRef}
            candles={candles}
            timeframe={timeframe}
            onReady={handleReady}
            onError={handleError}
            onCrosshairCandle={onCrosshairCandle}
            onCrosshairPoint={onCrosshairPoint}
            onSelectedCandle={onSelectedCandle}
            onChartClick={onChartClick}
            onDrawingHit={onDrawingHit}
            onFreehandPoint={onFreehandPoint}
            onDrawingPointer={onDrawingPointer}
            onDrawingsRenderStatus={onDrawingsRenderStatus}
          />
        </View>

        {/* Chart-relative overlays (indicator toolbar / watermark) — must not cover full gestures if box-none */}
        <View style={styles.overlayLayer} pointerEvents="box-none">
          {children}
        </View>

        {showLoadingOverlay ? (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <ActivityIndicator color={colors.accentPrimary} />
            <Text style={styles.loadingText}>Loading BTC/USDT…</Text>
          </View>
        ) : null}

        {errorMessage || chartError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{errorMessage ?? chartError}</Text>
            {onRetry ? (
              <Pressable onPress={onRetry} hitSlop={8} style={styles.retryButton}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: chartAppearance.background,
  },
  background: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  chartLayer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  overlayLayer: {
    ...StyleSheet.absoluteFill,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(10, 10, 13, 0.45)',
  },
  loadingText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  errorBanner: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.candleBearish,
    backgroundColor: 'rgba(12, 12, 14, 0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  errorText: {
    ...typography.caption,
    color: colors.candleBearish,
    flex: 1,
  },
  retryButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.controlBorder,
  },
  retryText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
  },
});
