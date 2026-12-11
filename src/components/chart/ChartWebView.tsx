import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type ComponentType,
  type Ref,
} from 'react';
import { StyleSheet, View } from 'react-native';
import WebViewSource, {
  type WebViewMessageEvent,
  type WebViewProps,
} from 'react-native-webview';

import type {
  ChartBridgeInboundMessage,
  ChartBridgeOutboundMessage,
  ChartDataViewMode,
  TradingChartHandle,
} from '../../types/chart';
import type { Candle, Timeframe } from '../../types/market';
import {
  parseInboundChartMessage,
  serializeOutboundChartMessage,
} from '../../utils/chartBridge';
import { buildChartHtml } from './chartHtml';

interface ChartWebViewProps {
  candles: Candle[];
  timeframe: Timeframe;
  onReady?: () => void;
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
  onError?: (message: string) => void;
}

interface WebViewImperativeHandle {
  injectJavaScript: (script: string) => void;
  postMessage: (message: string) => void;
}

/**
 * React 19 + react-native-webview class typings currently collapse props to `never`.
 * Cast through unknown to keep a strongly typed props surface without using `any`.
 */
const NativeWebView = WebViewSource as unknown as ComponentType<
  WebViewProps & { ref?: Ref<WebViewImperativeHandle> }
>;

export const ChartWebView = forwardRef<TradingChartHandle, ChartWebViewProps>(
  function ChartWebView(
    {
      candles,
      timeframe,
      onReady,
      onCrosshairCandle,
      onCrosshairPoint,
      onSelectedCandle,
      onChartClick,
      onDrawingHit,
      onFreehandPoint,
      onDrawingPointer,
      onDrawingsRenderStatus,
      onError,
    },
    ref,
  ) {
    const webRef = useRef<WebViewImperativeHandle | null>(null);
    const readyRef = useRef(false);
    const pendingRef = useRef<ChartBridgeOutboundMessage[]>([]);

    // Keep latest values in refs so the WebView onMessage handler stays stable
    // and does not force native prop churn / remounts on every candle update.
    const candlesRef = useRef(candles);
    const timeframeRef = useRef(timeframe);
    const onReadyRef = useRef(onReady);
    const onCrosshairCandleRef = useRef(onCrosshairCandle);
    const onCrosshairPointRef = useRef(onCrosshairPoint);
    const onSelectedCandleRef = useRef(onSelectedCandle);
    const onChartClickRef = useRef(onChartClick);
    const onDrawingHitRef = useRef(onDrawingHit);
    const onFreehandPointRef = useRef(onFreehandPoint);
    const onDrawingPointerRef = useRef(onDrawingPointer);
    const onDrawingsRenderStatusRef = useRef(onDrawingsRenderStatus);
    const onErrorRef = useRef(onError);

    candlesRef.current = candles;
    timeframeRef.current = timeframe;
    onReadyRef.current = onReady;
    onCrosshairCandleRef.current = onCrosshairCandle;
    onCrosshairPointRef.current = onCrosshairPoint;
    onSelectedCandleRef.current = onSelectedCandle;
    onChartClickRef.current = onChartClick;
    onDrawingHitRef.current = onDrawingHit;
    onFreehandPointRef.current = onFreehandPoint;
    onDrawingPointerRef.current = onDrawingPointer;
    onDrawingsRenderStatusRef.current = onDrawingsRenderStatus;
    onErrorRef.current = onError;

    const html = useMemo(() => buildChartHtml(), []);
    const source = useMemo(
      () => ({ html, baseUrl: 'https://localhost/' }),
      [html],
    );

    const sendMessage = useCallback((message: ChartBridgeOutboundMessage) => {
      if (!readyRef.current) {
        pendingRef.current.push(message);
        return;
      }

      const payload = serializeOutboundChartMessage(message);
      webRef.current?.injectJavaScript(`
        (function() {
          try {
            if (window.__GAINZALGO_CHART__ && window.__GAINZALGO_CHART__.handleMessage) {
              window.__GAINZALGO_CHART__.handleMessage(${payload});
            }
          } catch (error) {
            if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'error',
                message: error && error.message ? error.message : 'inject failed'
              }));
            }
          }
          true;
        })();
      `);
    }, []);

    const flushPending = useCallback(() => {
      const queued = pendingRef.current;
      pendingRef.current = [];
      queued.forEach((message) => sendMessage(message));
    }, [sendMessage]);

    useImperativeHandle(
      ref,
      () => ({
        setData: (nextCandles, view?: ChartDataViewMode) => {
          sendMessage({
            type: 'setData',
            candles: nextCandles,
            timeframe: timeframeRef.current,
            view: view ?? 'reset',
          });
        },
        updateCandle: (candle) => {
          sendMessage({ type: 'updateCandle', candle });
        },
        appendCandle: (candle) => {
          sendMessage({ type: 'appendCandle', candle });
        },
        reset: () => {
          sendMessage({ type: 'reset' });
        },
        setSelectionMarker: (time) => {
          sendMessage({ type: 'setSelectionMarker', time });
        },
        setSignalMarkers: (markers) => {
          sendMessage({ type: 'setSignalMarkers', markers });
        },
        setMaSeries: (series) => {
          sendMessage({ type: 'setMaSeries', series });
        },
        setChartType: (chartType) => {
          sendMessage({ type: 'setChartType', chartType });
        },
        applyAppearance: (appearance) => {
          sendMessage({ type: 'applyAppearance', appearance });
        },
        setDrawings: (drawings) => {
          sendMessage({ type: 'setDrawings', drawings });
        },
        setDrawingSelection: (selectedId, preview) => {
          sendMessage({ type: 'setDrawingSelection', selectedId, preview });
        },
        hitTestDrawing: (time, price) => {
          sendMessage({ type: 'hitTestDrawing', time, price });
        },
        setDrawingMode: (mode) => {
          sendMessage({ type: 'setDrawingMode', mode });
        },
        setCursorMode: (mode) => {
          sendMessage({ type: 'setCursorMode', mode });
        },
        resetPriceScale: () => {
          sendMessage({ type: 'resetPriceScale' });
        },
      }),
      [sendMessage],
    );

    // Candles are pushed imperatively via TradingChartHandle.setData so Replay
    // can choose reset/follow/preserve without a props-driven fitContent loop.
    useEffect(() => {
      timeframeRef.current = timeframe;
    }, [timeframe]);

    const handleMessage = useCallback(
      (event: WebViewMessageEvent) => {
        const message: ChartBridgeInboundMessage | null = parseInboundChartMessage(
          event.nativeEvent.data,
        );
        if (!message) {
          onErrorRef.current?.('Received invalid chart bridge message.');
          return;
        }

        switch (message.type) {
          case 'ready':
            readyRef.current = true;
            onReadyRef.current?.();
            sendMessage({
              type: 'setData',
              candles: candlesRef.current,
              timeframe: timeframeRef.current,
              view: 'reset',
            });
            flushPending();
            break;
          case 'crosshairMove':
            onCrosshairCandleRef.current?.(message.candle);
            onCrosshairPointRef.current?.({
              time: message.time,
              price: message.price,
            });
            break;
          case 'candleSelect':
            onSelectedCandleRef.current?.(message.candle);
            break;
          case 'chartClick':
            onChartClickRef.current?.({
              time: message.time,
              price: message.price,
              candle: message.candle,
            });
            break;
          case 'drawingHit':
            onDrawingHitRef.current?.({
              id: message.id,
              time: message.time,
              price: message.price,
            });
            break;
          case 'freehandPoint':
            onFreehandPointRef.current?.({
              time: message.time,
              price: message.price,
              phase: message.phase,
            });
            break;
          case 'drawingPointer':
            onDrawingPointerRef.current?.({
              phase: message.phase,
              time: message.time,
              price: message.price,
              target: message.target,
              drawingId: message.drawingId,
              handleIndex: message.handleIndex,
              moved: message.moved,
            });
            break;
          case 'drawingsRenderStatus':
            onDrawingsRenderStatusRef.current?.({
              unresolved: message.unresolved,
              rendered: message.rendered,
              total: message.total,
            });
            break;
          case 'error':
            onErrorRef.current?.(message.message);
            break;
          default:
            break;
        }
      },
      [flushPending, sendMessage],
    );

    return (
      <View style={styles.container}>
        <NativeWebView
          ref={webRef}
          originWhitelist={['*']}
          source={source}
          onMessage={handleMessage}
          style={styles.webview}
          containerStyle={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          setSupportMultipleWindows={false}
          androidLayerType="hardware"
          mixedContentMode="always"
        />
      </View>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
