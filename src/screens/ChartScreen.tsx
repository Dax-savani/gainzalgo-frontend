import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AlertEventNotice } from '../components/alerts/AlertEventNotice';
import { AlertsPanel } from '../components/alerts/AlertsPanel';
import { ChartHeader } from '../components/chart/ChartHeader';
import { ChartOptionsSheet } from '../components/chart/ChartOptionsSheet';
import { ChartSettingsSheet } from '../components/chart/ChartSettingsSheet';
import { ChartStatusLine } from '../components/chart/ChartStatusLine';
import { ChartWatermark } from '../components/chart/ChartWatermark';
import { AnnotationTextDialog } from '../components/chart/AnnotationTextDialog';
import { DrawingStyleToolbar } from '../components/chart/DrawingStyleToolbar';
import { DrawingToolsSheet } from '../components/chart/DrawingToolsSheet';
import { IndicatorSettingsSheet } from '../components/chart/IndicatorSettingsSheet';
import { IndicatorToolbar } from '../components/chart/IndicatorToolbar';
import { StrategyInfoModal } from '../components/chart/StrategyInfoModal';
import { TradingChart } from '../components/chart/TradingChart';
import {
  getDrawingToolDefinition,
  isSupportedDrawingToolId,
} from '../constants/drawingToolsCatalog';
import { ReplaySelectionBanner } from '../components/replay/ReplaySelectionBanner';
import { ReplayToolbar } from '../components/replay/ReplayToolbar';
import { SUPPORTED_INSTRUMENT } from '../constants/market';
import {
  colors,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../constants/theme';
import { useAlertEvaluation } from '../hooks/useAlertEvaluation';
import { useAlerts } from '../hooks/useAlerts';
import { useMarketData } from '../hooks/useMarketData';
import { useReplayController } from '../hooks/useReplayController';
import { useChartPreferencesStore } from '../store/chartPreferencesStore';
import { useDrawingStore } from '../store/drawingStore';
import { useAppStore } from '../store/useAppStore';
import { toAlertTimeframe } from '../types/alerts';
import type {
  ChartSeriesType,
  ChartTimeframe,
  MarketUiStatus,
  TradingChartHandle,
} from '../types/chart';
import type { DrawingInteractionMode, DrawingToolId } from '../types/drawings';
import type { Candle } from '../types/market';
import { getCandleStats } from '../utils/candleStats';
import { buildChartAppearancePayload } from '../utils/chartAppearanceOptions';
import { shouldDismissAlertsKeyboardFirst } from '../utils/alertsKeyboardLayout';
import { resolveChartHardwareBackAction } from '../utils/chartHardwareBack';
import {
  resolveChartOptionsSection,
  resolveSupportedChartType,
  shouldApplyTimeframeChange,
  shouldShowChartOptions,
  shouldStartReplayFromOptions,
  type ChartOptionsSection,
} from '../utils/chartOptionsNavigation';
import {
  toDrawingBridgeItems,
  toDrawingBridgePreview,
} from '../utils/drawingBridge';
import {
  formatElapsed,
  priceDifference,
} from '../utils/drawingGeometry';
import { toDrawingOverlayMode } from '../utils/drawingGesturePolicy';
import { isDrawingWithinReplayHorizon } from '../utils/drawingOverlayMath';
import {
  buildMaLineData,
  SMA_FAST_PERIOD,
  SMA_SLOW_PERIOD,
} from '../utils/sma';

export function ChartScreen() {
  const insets = useSafeAreaInsets();
  const selectedTimeframe = useAppStore((state) => state.selectedTimeframe);
  const setSelectedTimeframe = useAppStore((state) => state.setSelectedTimeframe);
  const applied = useChartPreferencesStore((state) => state.applied);
  const preferencesHydrated = useChartPreferencesStore((state) => state.hydrated);
  const hydratePreferences = useChartPreferencesStore((state) => state.hydrate);
  const setIndicatorMarkersVisible = useChartPreferencesStore(
    (state) => state.setIndicatorMarkersVisible,
  );
  const drawings = useDrawingStore((state) => state.drawings);
  const selectedDrawingTool = useDrawingStore((state) => state.selectedTool);
  const selectedDrawingId = useDrawingStore((state) => state.selectedDrawingId);
  const drawingInteraction = useDrawingStore((state) => state.interaction);
  const setSelectedDrawingTool = useDrawingStore((state) => state.setSelectedTool);
  const selectDrawing = useDrawingStore((state) => state.selectDrawing);
  const placeDrawingPoint = useDrawingStore((state) => state.placePoint);
  const updatePlacementPreview = useDrawingStore(
    (state) => state.updatePlacementPreview,
  );
  const getPlacementPreview = useDrawingStore(
    (state) => state.getPlacementPreview,
  );
  const beginAnchorDrag = useDrawingStore((state) => state.beginAnchorDrag);
  const updateAnchorDrag = useDrawingStore((state) => state.updateAnchorDrag);
  const endAnchorDrag = useDrawingStore((state) => state.endAnchorDrag);
  const beginBodyDrag = useDrawingStore((state) => state.beginBodyDrag);
  const updateBodyDrag = useDrawingStore((state) => state.updateBodyDrag);
  const endBodyDrag = useDrawingStore((state) => state.endBodyDrag);
  const updateSelectedAppearance = useDrawingStore(
    (state) => state.updateSelectedAppearance,
  );
  const toggleSelectedLock = useDrawingStore((state) => state.toggleSelectedLock);
  const deleteSelectedDrawing = useDrawingStore((state) => state.deleteSelected);
  const appendFreehandPoint = useDrawingStore(
    (state) => state.appendFreehandPoint,
  );
  const finishFreehand = useDrawingStore((state) => state.finishFreehand);
  const eraseDrawingAt = useDrawingStore((state) => state.eraseAt);
  const commitTextAnnotation = useDrawingStore(
    (state) => state.commitTextAnnotation,
  );
  const pendingMeasure = useDrawingStore((state) => state.pendingMeasure);
  const clearPendingMeasure = useDrawingStore(
    (state) => state.clearPendingMeasure,
  );
  const cancelDrawingInteraction = useDrawingStore(
    (state) => state.cancelInteraction,
  );
  const selectedDrawing = useMemo(
    () => drawings.find((item) => item.id === selectedDrawingId) ?? null,
    [drawings, selectedDrawingId],
  );

  const {
    candles,
    latestCandle,
    uiStatus,
    error,
    retry,
    bindChartHandle,
    getLiveCandles,
    setLiveUpdatesPaused,
    replaceVisibleDataset,
    restoreLiveDataset,
  } = useMarketData(selectedTimeframe);

  const replay = useReplayController({
    timeframe: selectedTimeframe,
    getLiveCandles,
    setLiveUpdatesPaused,
    replaceVisibleDataset,
    restoreLiveDataset,
  });

  const alerts = useAlerts(toAlertTimeframe(selectedTimeframe));

  const [inspectedCandle, setInspectedCandle] = useState<Candle | null>(null);
  const [chartHandle, setChartHandle] = useState<TradingChartHandle | null>(null);
  const [indicatorToolbarVisible, setIndicatorToolbarVisible] = useState(true);
  const [unresolvedDrawingTip, setUnresolvedDrawingTip] = useState(false);
  const unresolvedTipKeyRef = useRef<string | null>(null);
  const [chartOptionsOpen, setChartOptionsOpen] = useState(false);
  const [chartOptionsSection, setChartOptionsSection] =
    useState<ChartOptionsSection>('top');
  const [chartSettingsOpen, setChartSettingsOpen] = useState(false);
  const [indicatorSettingsOpen, setIndicatorSettingsOpen] = useState(false);
  const [drawingToolsOpen, setDrawingToolsOpen] = useState(false);
  const [strategyInfoOpen, setStrategyInfoOpen] = useState(false);
  const [chartType, setChartType] = useState<ChartSeriesType>('candles');
  const [ohlcHeight, setOhlcHeight] = useState(72);
  const indicatorsVisible = applied.indicator.showMarkers;

  const inReplay = replay.active;
  // Markers + MA lines share this series so aggregate-trade Replay cannot show
  // BUY/SELL from live final OHLC while the chart shows reconstructed closes.
  const displayCandles =
    inReplay && replay.visibleCandles != null ? replay.visibleCandles : candles;
  const displayLatest =
    inReplay && replay.currentCandle != null ? replay.currentCandle : latestCandle;
  const displayStatus: MarketUiStatus = inReplay ? 'replay' : uiStatus;

  const { markers } = useAlertEvaluation({
    markerCandles: displayCandles,
    evaluationCandles: candles,
    timeframe: selectedTimeframe,
    isReplay: inReplay,
  });

  const activeCandle = inspectedCandle ?? displayLatest;

  useEffect(() => {
    void hydratePreferences();
  }, [hydratePreferences]);

  const statsSeries = useMemo(
    () => mergeLatestIntoSeries(displayCandles, displayLatest),
    [displayCandles, displayLatest],
  );

  const stats = useMemo(() => {
    if (!activeCandle) {
      return null;
    }
    const previousClose =
      inspectedCandle != null
        ? findPreviousClose(statsSeries, inspectedCandle.time)
        : findPreviousCloseForLatest(statsSeries, activeCandle);
    return getCandleStats(activeCandle, previousClose);
  }, [activeCandle, inspectedCandle, statsSeries]);

  useEffect(() => {
    setInspectedCandle(null);
  }, [
    replay.status,
    replay.position,
    replay.progress.current,
    replay.dataMode,
  ]);

  useEffect(() => {
    if (!chartHandle) {
      return;
    }
    if (replay.status === 'selecting' && replay.candidateTime != null) {
      chartHandle.setSelectionMarker(replay.candidateTime);
      return;
    }
    chartHandle.setSelectionMarker(null);
  }, [chartHandle, replay.candidateTime, replay.status]);

  useEffect(() => {
    if (!chartHandle || !preferencesHydrated) {
      return;
    }
    chartHandle.applyAppearance(buildChartAppearancePayload(applied));
  }, [applied, chartHandle, preferencesHydrated]);

  const replayHorizonTime = useMemo(() => {
    if (!inReplay || displayCandles.length === 0) {
      return null;
    }
    return displayCandles[displayCandles.length - 1].time;
  }, [displayCandles, inReplay]);

  const bridgeDrawings = useMemo(() => {
    const visible = inReplay
      ? drawings.filter((drawing) =>
          isDrawingWithinReplayHorizon(drawing, replayHorizonTime),
        )
      : drawings;
    return toDrawingBridgeItems(visible);
  }, [drawings, inReplay, replayHorizonTime]);

  useEffect(() => {
    chartHandle?.setDrawings(bridgeDrawings);
  }, [bridgeDrawings, chartHandle]);

  useEffect(() => {
    if (!chartHandle) {
      return;
    }
    const preview =
      drawingInteraction.kind === 'placing'
        ? toDrawingBridgePreview(getPlacementPreview())
        : null;
    chartHandle.setDrawingSelection(selectedDrawingId, preview);
  }, [
    chartHandle,
    drawings,
    drawingInteraction,
    getPlacementPreview,
    selectedDrawingId,
  ]);

  useEffect(() => {
    if (!chartHandle) {
      return;
    }
    chartHandle.setDrawingMode(
      toDrawingOverlayMode({
        interactionKind: drawingInteraction.kind,
        selectedDrawingId,
      }),
    );
  }, [chartHandle, drawingInteraction.kind, selectedDrawingId]);

  useEffect(() => {
    if (!isSupportedDrawingToolId(selectedDrawingTool)) {
      setSelectedDrawingTool('cursor');
      cancelDrawingInteraction();
    }
  }, [
    cancelDrawingInteraction,
    selectedDrawingTool,
    setSelectedDrawingTool,
  ]);

  useEffect(() => {
    if (!chartHandle) {
      return;
    }
    // Final scope only exposes Cross as a cursor mode.
    chartHandle.setCursorMode('cursor');
  }, [applied, chartHandle, selectedDrawingTool]);

  useEffect(() => {
    if (replay.status === 'inactive') {
      return;
    }
    // Block drawing conflicts for selection and active playback transitions.
    cancelDrawingInteraction();
    selectDrawing(null);
    if (replay.status === 'selecting') {
      setDrawingToolsOpen(false);
    }
  }, [cancelDrawingInteraction, replay.status, selectDrawing]);

  useEffect(() => {
    unresolvedTipKeyRef.current = null;
    setUnresolvedDrawingTip(false);
  }, [selectedTimeframe]);

  useEffect(() => {
    const onHardwareBack = () => {
      const action = resolveChartHardwareBackAction({
        alertsCloseConfirmOpen: alerts.closeConfirmOpen,
        alertsDiscardOpen: alerts.discardOpen,
        alertsPanelOpen: alerts.panelOpen,
        chartOptionsOpen,
        drawingToolsOpen,
        chartSettingsOpen,
        indicatorSettingsOpen,
        drawingInteractionKind: drawingInteraction.kind,
        selectedDrawingTool,
        selectedDrawingId,
        replayStatus: replay.status,
      });
      switch (action) {
        case 'keep-editing-alerts':
          alerts.keepEditing();
          return true;
        case 'close-alerts':
          // Prefer dismissing the soft keyboard before closing Alerts.
          if (shouldDismissAlertsKeyboardFirst(Keyboard.isVisible())) {
            Keyboard.dismiss();
            return true;
          }
          alerts.requestClosePanel();
          return true;
        case 'close-chart-options':
          setChartOptionsOpen(false);
          return true;
        case 'close-drawing-tools':
          setDrawingToolsOpen(false);
          return true;
        case 'close-chart-settings':
          setChartSettingsOpen(false);
          return true;
        case 'close-indicator-settings':
          setIndicatorSettingsOpen(false);
          return true;
        case 'cancel-drawing-interaction':
          cancelDrawingInteraction();
          selectDrawing(null);
          return true;
        case 'clear-drawing-tool':
          useDrawingStore.getState().setSelectedTool('cursor');
          return true;
        case 'cancel-replay-selection':
          replay.cancelSelection();
          return true;
        case 'exit-replay':
          replay.exitReplay();
          return true;
        case 'propagate':
        default:
          return false;
      }
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onHardwareBack);
    return () => sub.remove();
  }, [
    alerts.closeConfirmOpen,
    alerts.discardOpen,
    alerts.keepEditing,
    alerts.panelOpen,
    alerts.requestClosePanel,
    cancelDrawingInteraction,
    chartOptionsOpen,
    chartSettingsOpen,
    drawingInteraction.kind,
    drawingToolsOpen,
    indicatorSettingsOpen,
    replay.cancelSelection,
    replay.exitReplay,
    replay.status,
    selectDrawing,
    selectedDrawingId,
    selectedDrawingTool,
  ]);

  useEffect(() => {
    if (!chartHandle) {
      return;
    }
    if (!indicatorsVisible) {
      chartHandle.setSignalMarkers([]);
      return;
    }
    // markerCandles already equal displayCandles (Replay-visible / live).
    chartHandle.setSignalMarkers(markers);
  }, [chartHandle, indicatorsVisible, markers]);

  // MA 20/44 lines follow the displayed dataset (Replay shows only visible
  // candles, so no lookahead). The Eye toggle clears both lines; per-line
  // show/color/thickness flows through the appearance payload.
  useEffect(() => {
    if (!chartHandle) {
      return;
    }
    if (!indicatorsVisible) {
      chartHandle.setMaSeries({ ma20: [], ma44: [] });
      return;
    }
    chartHandle.setMaSeries({
      ma20: buildMaLineData(displayCandles, SMA_FAST_PERIOD),
      ma44: buildMaLineData(displayCandles, SMA_SLOW_PERIOD),
    });
  }, [chartHandle, displayCandles, indicatorsVisible]);

  useEffect(() => {
    chartHandle?.setChartType(chartType);
  }, [chartHandle, chartType]);

  const handleSelectTimeframe = useCallback(
    (timeframe: ChartTimeframe) => {
      if (
        !shouldApplyTimeframeChange({
          next: timeframe,
          current: selectedTimeframe as ChartTimeframe,
          replayActive: inReplay,
        })
      ) {
        return;
      }
      setInspectedCandle(null);
      setSelectedTimeframe(timeframe);
    },
    [inReplay, selectedTimeframe, setSelectedTimeframe],
  );

  const handleCrosshairCandle = useCallback(
    (candle: Candle | null) => {
      if (replay.status === 'selecting') {
        return;
      }
      if (candle == null && inReplay && replay.status === 'playing') {
        return;
      }
      setInspectedCandle(candle);
    },
    [inReplay, replay.status],
  );

  const handleCrosshairPoint = useCallback(
    (payload: { time: number | null; price: number | null }) => {
      if (inReplay) {
        return;
      }
      if (
        drawingInteraction.kind === 'placing' &&
        drawingInteraction.anchors.length > 0 &&
        payload.time != null &&
        payload.price != null
      ) {
        updatePlacementPreview({
          time: payload.time,
          price: payload.price,
        });
      }
    },
    [drawingInteraction, inReplay, updatePlacementPreview],
  );

  const handleSelectedCandle = useCallback(
    (candle: Candle | null) => {
      if (drawingInteraction.kind !== 'idle') {
        return;
      }
      if (replay.status === 'selecting') {
        replay.onChartCandleSelected(candle);
        return;
      }
      setInspectedCandle(candle);
    },
    [drawingInteraction.kind, replay.onChartCandleSelected, replay.status],
  );

  const handleChartClick = useCallback(
    (payload: {
      time: number | null;
      price: number | null;
      candle: Candle | null;
    }) => {
      if (inReplay) {
        return;
      }
      // Placement is capture-free: LWC click places anchors (pinch/pan stay free).
      if (drawingInteraction.kind === 'placing') {
        placeDrawingPoint({
          symbol: SUPPORTED_INSTRUMENT.symbol,
          time: payload.time,
          price: payload.price,
          appearance: { ...applied.drawings },
        });
        return;
      }
      // Idle Cross: tap tests drawings for selection / empty deselect.
      // When a drawing is selected, empty presses are not captured by the
      // overlay so chart pan still works — hit-test null clears selection.
      if (drawingInteraction.kind === 'idle') {
        chartHandle?.hitTestDrawing(payload.time, payload.price);
        return;
      }
      if (drawingInteraction.kind === 'erasing') {
        chartHandle?.hitTestDrawing(payload.time, payload.price);
        return;
      }
      if (
        drawingInteraction.kind === 'freehand' ||
        drawingInteraction.kind === 'awaitingText' ||
        drawingInteraction.kind === 'dragging-anchor' ||
        drawingInteraction.kind === 'dragging-body'
      ) {
        // Freehand / editing use drawingPointer capture path.
        return;
      }
    },
    [
      applied.drawings,
      chartHandle,
      drawingInteraction.kind,
      inReplay,
      placeDrawingPoint,
    ],
  );

  const handleDrawingHit = useCallback(
    (payload: {
      id: string | null;
      time: number | null;
      price: number | null;
    }) => {
      if (inReplay) {
        return;
      }
      if (drawingInteraction.kind === 'erasing') {
        eraseDrawingAt({ ...payload, hitDrawingId: payload.id });
        return;
      }
      if (drawingInteraction.kind === 'idle') {
        selectDrawing(payload.id);
      }
    },
    [drawingInteraction.kind, eraseDrawingAt, inReplay, selectDrawing],
  );

  const handleDrawingPointer = useCallback(
    (payload: {
      phase: 'start' | 'move' | 'end' | 'cancel';
      time: number | null;
      price: number | null;
      target: 'empty' | 'body' | 'handle';
      drawingId: string | null;
      handleIndex: 0 | 1 | null;
      moved: boolean;
    }) => {
      if (inReplay) {
        return;
      }

      // Placement uses chartClick + crosshair (capture-free). Ignore stray pointers.
      if (drawingInteraction.kind === 'placing') {
        if (payload.phase === 'cancel') {
          updatePlacementPreview(null);
        }
        return;
      }

      if (
        drawingInteraction.kind === 'dragging-anchor' ||
        drawingInteraction.kind === 'dragging-body'
      ) {
        if (payload.phase === 'move' && payload.time != null && payload.price != null) {
          if (drawingInteraction.kind === 'dragging-anchor') {
            updateAnchorDrag({ time: payload.time, price: payload.price });
          } else {
            updateBodyDrag({ time: payload.time, price: payload.price });
          }
          return;
        }
        if (payload.phase === 'end' || payload.phase === 'cancel') {
          if (drawingInteraction.kind === 'dragging-anchor') {
            endAnchorDrag(payload.phase === 'end');
          } else {
            endBodyDrag(payload.phase === 'end');
          }
        }
        return;
      }

      // selected / idle-with-selection via capture mode
      if (payload.phase === 'start') {
        if (payload.target === 'handle' && payload.drawingId && payload.handleIndex != null) {
          beginAnchorDrag(payload.drawingId, payload.handleIndex);
          return;
        }
        if (
          payload.target === 'body' &&
          payload.drawingId &&
          payload.time != null &&
          payload.price != null
        ) {
          beginBodyDrag(payload.drawingId, {
            time: payload.time,
            price: payload.price,
          });
          return;
        }
        return;
      }

      if (payload.phase === 'end' && !payload.moved && payload.target === 'empty') {
        selectDrawing(null);
        return;
      }
      if (payload.phase === 'end' && !payload.moved && payload.target === 'body') {
        selectDrawing(payload.drawingId);
      }
    },
    [
      applied.drawings,
      beginAnchorDrag,
      beginBodyDrag,
      drawingInteraction.kind,
      endAnchorDrag,
      endBodyDrag,
      inReplay,
      placeDrawingPoint,
      selectDrawing,
      updateAnchorDrag,
      updateBodyDrag,
      updatePlacementPreview,
    ],
  );

  const handleFreehandPoint = useCallback(
    (payload: {
      time: number | null;
      price: number | null;
      phase: 'start' | 'move' | 'end';
    }) => {
      if (
        drawingInteraction.kind !== 'freehand' ||
        payload.time == null ||
        payload.price == null
      ) {
        return;
      }
      appendFreehandPoint({ time: payload.time, price: payload.price });
      if (payload.phase === 'end') {
        finishFreehand({
          symbol: SUPPORTED_INSTRUMENT.symbol,
          appearance: { ...applied.drawings },
        });
      }
    },
    [
      applied.drawings,
      appendFreehandPoint,
      drawingInteraction.kind,
      finishFreehand,
    ],
  );

  const handleChartHandle = useCallback(
    (handle: TradingChartHandle | null) => {
      setChartHandle(handle);
      bindChartHandle(handle);
      if (handle) {
        handle.setChartType(chartType);
      }
    },
    [bindChartHandle, chartType],
  );

  const handleStartReplay = useCallback(() => {
    if (!shouldStartReplayFromOptions({ replayActive: inReplay })) {
      return;
    }
    setChartOptionsOpen(false);
    setInspectedCandle(null);
    replay.startReplaySelection();
  }, [inReplay, replay.startReplaySelection]);

  const handleExitReplay = useCallback(() => {
    setInspectedCandle(null);
    replay.exitReplay();
  }, [replay.exitReplay]);

  const handleReselect = useCallback(() => {
    setInspectedCandle(null);
    replay.reselectStart();
  }, [replay.reselectStart]);

  const handleOpenAlerts = useCallback(() => {
    setChartOptionsOpen(false);
    setChartSettingsOpen(false);
    setIndicatorSettingsOpen(false);
    setDrawingToolsOpen(false);
    alerts.openAlerts('this-chart');
  }, [alerts.openAlerts]);

  const handleSelectChartType = useCallback((type: ChartSeriesType) => {
    setChartType(resolveSupportedChartType(type));
  }, []);

  const openChartOptions = useCallback(() => {
    setDrawingToolsOpen(false);
    setChartSettingsOpen(false);
    setIndicatorSettingsOpen(false);
    setChartOptionsSection(resolveChartOptionsSection('menu'));
    setChartOptionsOpen(true);
  }, []);

  const openChartOptionsAtTimeframe = useCallback(() => {
    setDrawingToolsOpen(false);
    setChartSettingsOpen(false);
    setIndicatorSettingsOpen(false);
    setChartOptionsSection(resolveChartOptionsSection('timeframe'));
    setChartOptionsOpen(true);
  }, []);

  const openDrawingTools = useCallback(() => {
    setChartOptionsOpen(false);
    setChartSettingsOpen(false);
    setIndicatorSettingsOpen(false);
    setDrawingToolsOpen(true);
  }, []);

  const openChartSettings = useCallback(() => {
    setChartOptionsOpen(false);
    setIndicatorSettingsOpen(false);
    setDrawingToolsOpen(false);
    setChartSettingsOpen(true);
  }, []);

  const openIndicatorSettings = useCallback(() => {
    setChartOptionsOpen(false);
    setChartSettingsOpen(false);
    setDrawingToolsOpen(false);
    setIndicatorSettingsOpen(true);
  }, []);

  const openAbout = useCallback(() => {
    setChartOptionsOpen(false);
    setChartSettingsOpen(false);
    setIndicatorSettingsOpen(false);
    setDrawingToolsOpen(false);
    setStrategyInfoOpen(true);
  }, []);

  const toggleIndicatorsVisible = useCallback(() => {
    void setIndicatorMarkersVisible(!indicatorsVisible);
  }, [indicatorsVisible, setIndicatorMarkersVisible]);

  const handleSelectDrawingTool = useCallback(
    (tool: DrawingToolId) => {
      if (inReplay) {
        return;
      }
      setSelectedDrawingTool(tool);
    },
    [inReplay, setSelectedDrawingTool],
  );

  const handleDrawingsRenderStatus = useCallback(
    (payload: { unresolved: number; rendered: number; total: number }) => {
      if (payload.total === 0 || payload.unresolved === 0) {
        setUnresolvedDrawingTip(false);
        return;
      }
      // One tip per timeframe + unresolved signature — not on every market tick.
      const key = `${selectedTimeframe}:${payload.unresolved}:${payload.total}`;
      if (unresolvedTipKeyRef.current === key) {
        return;
      }
      unresolvedTipKeyRef.current = key;
      setUnresolvedDrawingTip(true);
    },
    [selectedTimeframe],
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ChartHeader
        onOpenChartOptions={openChartOptions}
        onOpenDrawingTools={openDrawingTools}
      />
      {replay.status === 'selecting' ? (
        <ReplaySelectionBanner
          error={replay.error}
          onCancel={replay.cancelSelection}
        />
      ) : null}
      {(drawingInteraction.kind === 'placing' ||
        drawingInteraction.kind === 'erasing' ||
        drawingInteraction.kind === 'freehand' ||
        drawingInteraction.kind === 'awaitingText' ||
        drawingInteraction.kind === 'measurePreview' ||
        pendingMeasure) ? (
        <DrawingModeBanner
          interaction={
            drawingInteraction.kind === 'idle' ||
            drawingInteraction.kind === 'dragging-anchor' ||
            drawingInteraction.kind === 'dragging-body'
              ? null
              : drawingInteraction
          }
          measureLabel={
            pendingMeasure
              ? (() => {
                  const price = priceDifference(
                    pendingMeasure.start.price,
                    pendingMeasure.end.price,
                  );
                  const elapsed = formatElapsed(
                    Math.abs(
                      pendingMeasure.end.time - pendingMeasure.start.time,
                    ),
                  );
                  const pct =
                    price.percent == null
                      ? ''
                      : ` (${price.percent.toFixed(2)}%)`;
                  return `Measure: ${price.absolute.toFixed(2)}${pct} · ${elapsed}`;
                })()
              : null
          }
          onCancel={() => {
            clearPendingMeasure();
            cancelDrawingInteraction();
          }}
        />
      ) : null}
      {unresolvedDrawingTip &&
      drawingInteraction.kind === 'idle' &&
      !pendingMeasure ? (
        <View style={styles.drawingBanner} accessibilityRole="summary">
          <Text style={styles.drawingBannerText}>
            Some drawings are hidden on this timeframe because their times are
            not available. They are kept and return when those times exist again.
          </Text>
          <Pressable
            style={styles.drawingCancel}
            onPress={() => setUnresolvedDrawingTip(false)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss drawing visibility tip"
          >
            <Text style={styles.drawingCancelText}>Dismiss</Text>
          </Pressable>
        </View>
      ) : null}
      <View
        style={[
          styles.chartArea,
          // Live mode: reserve Android nav inset. Replay toolbar owns its own inset.
          !inReplay || replay.status === 'selecting'
            ? { paddingBottom: Math.max(insets.bottom, 0) }
            : null,
        ]}
      >
        <View style={styles.chartSurface}>
          <TradingChart
            candles={displayCandles}
            timeframe={selectedTimeframe}
            uiStatus={displayStatus}
            errorMessage={inReplay ? replay.error : error}
            onRetry={inReplay ? undefined : retry}
            onCrosshairCandle={handleCrosshairCandle}
            onCrosshairPoint={handleCrosshairPoint}
            onSelectedCandle={handleSelectedCandle}
            onChartClick={handleChartClick}
            onDrawingHit={handleDrawingHit}
            onFreehandPoint={handleFreehandPoint}
            onDrawingPointer={handleDrawingPointer}
            onDrawingsRenderStatus={handleDrawingsRenderStatus}
            onHandleChange={handleChartHandle}
            backgroundOpacity={applied.canvas.backgroundImageOpacity}
          >
            <View style={styles.chartTopChrome} pointerEvents="box-none">
              <ChartStatusLine
                timeframe={selectedTimeframe}
                stats={stats}
                uiStatus={displayStatus}
                replayMode={inReplay ? replay.dataMode : null}
                inspecting={inspectedCandle != null}
                visibility={applied.statusLine}
                lockedHint={
                  inReplay ? `TF locked · ${selectedTimeframe}` : null
                }
                onHeightChange={setOhlcHeight}
                onPressTimeframe={openChartOptionsAtTimeframe}
              />
            </View>
            <DrawingStyleToolbar
              visible={selectedDrawing != null && !inReplay}
              appearance={
                selectedDrawing?.appearance ?? {
                  color: applied.drawings.color,
                  lineWidth: applied.drawings.lineWidth,
                  opacity: applied.drawings.opacity,
                  lineStyle: applied.drawings.lineStyle,
                }
              }
              locked={Boolean(selectedDrawing?.locked)}
              onChangeAppearance={updateSelectedAppearance}
              onToggleLock={toggleSelectedLock}
              onDelete={deleteSelectedDrawing}
              onClose={() => selectDrawing(null)}
            />
            <IndicatorToolbar
              visible={indicatorToolbarVisible}
              indicatorsVisible={indicatorsVisible}
              onToggleIndicatorsVisible={toggleIndicatorsVisible}
              onOpenSettings={openIndicatorSettings}
              onOpenAbout={openAbout}
              onOpenAlerts={handleOpenAlerts}
              onHide={() => setIndicatorToolbarVisible(false)}
              topOffset={ohlcHeight + spacing[4]}
            />
            <ChartWatermark opacity={applied.canvas.watermarkOpacity} />
          </TradingChart>
          {alerts.notice ? (
            <AlertEventNotice
              message={alerts.notice.message}
              kind={alerts.notice.kind}
              bottomOffset={12}
            />
          ) : null}
        </View>
        {replay.status === 'paused' ||
        replay.status === 'playing' ||
        replay.status === 'completed' ||
        replay.status === 'loading' ||
        replay.status === 'error' ? (
          <ReplayToolbar
            status={replay.status}
            timeframe={selectedTimeframe}
            speed={replay.speed}
            intervalId={replay.intervalId}
            dataMode={replay.dataMode}
            progressCurrent={replay.progress.current}
            progressTotal={replay.progress.total}
            progressLoadedOnly={replay.progress.totalIsLoadedOnly === true}
            toolbarVisible={replay.toolbarVisible}
            canAdvance={replay.canAdvance}
            canStepBack={replay.canStepBack}
            onReselect={handleReselect}
            onTogglePlayPause={replay.togglePlayPause}
            onStepBack={replay.stepBack}
            onStep={replay.step}
            onJumpToRealtime={replay.jumpToRealtime}
            onChangeSpeed={replay.changeSpeed}
            onChangeInterval={replay.changeInterval}
            onToggleToolbar={() =>
              replay.setToolbarVisible(!replay.toolbarVisible)
            }
            onExit={handleExitReplay}
          />
        ) : null}
      </View>
      <ChartOptionsSheet
        visible={shouldShowChartOptions({
          chartOptionsOpen,
          alertsPanelOpen: alerts.panelOpen,
        })}
        onClose={() => setChartOptionsOpen(false)}
        initialSection={chartOptionsSection}
        selectedTimeframe={selectedTimeframe as ChartTimeframe}
        onSelectTimeframe={handleSelectTimeframe}
        timeframeDisabled={inReplay}
        chartType={chartType}
        onSelectChartType={handleSelectChartType}
        indicatorsVisible={indicatorsVisible}
        onToggleIndicatorsVisible={toggleIndicatorsVisible}
        indicatorToolbarVisible={indicatorToolbarVisible}
        onShowIndicatorToolbar={() => setIndicatorToolbarVisible(true)}
        onOpenAlerts={handleOpenAlerts}
        onOpenReplay={handleStartReplay}
        replayActive={inReplay}
        onOpenStrategyInfo={openAbout}
        onOpenChartSettings={openChartSettings}
        onOpenIndicatorSettings={openIndicatorSettings}
      />
      <ChartSettingsSheet
        visible={chartSettingsOpen}
        onClose={() => setChartSettingsOpen(false)}
        onResetPriceScale={() => {
          chartHandle?.resetPriceScale();
        }}
      />
      <IndicatorSettingsSheet
        visible={indicatorSettingsOpen}
        onClose={() => setIndicatorSettingsOpen(false)}
      />
      <DrawingToolsSheet
        visible={drawingToolsOpen}
        onClose={() => setDrawingToolsOpen(false)}
        onSelectTool={handleSelectDrawingTool}
        drawingsDisabled={inReplay}
        disabledReason={
          replay.status === 'selecting'
            ? 'Finish or cancel Replay selection before drawing.'
            : 'Exit Replay before using drawing tools.'
        }
        onClearedAll={() => {
          alerts.showNotice('All drawings cleared', 'success');
        }}
      />
      <StrategyInfoModal
        visible={strategyInfoOpen}
        onClose={() => setStrategyInfoOpen(false)}
      />
      <AnnotationTextDialog
        visible={drawingInteraction.kind === 'awaitingText'}
        title={
          drawingInteraction.kind === 'awaitingText' &&
          drawingInteraction.tool === 'note'
            ? 'Note'
            : 'Text'
        }
        onCancel={cancelDrawingInteraction}
        onSubmit={(text) => {
          commitTextAnnotation({
            symbol: SUPPORTED_INSTRUMENT.symbol,
            text,
            appearance: { ...applied.drawings },
          });
        }}
      />
      <AlertsPanel alerts={alerts} />
    </View>
  );
}

function DrawingModeBanner({
  interaction,
  onCancel,
  measureLabel,
}: {
  interaction: Exclude<
    DrawingInteractionMode,
    {
      kind:
        | 'idle'
        | 'dragging-anchor'
        | 'dragging-body'
        | 'selected';    }
  > | null;
  onCancel: () => void;
  measureLabel?: string | null;
}) {
  const instruction = measureLabel
    ? measureLabel
    : interaction == null
      ? ''
      : interaction.kind === 'freehand'
        ? 'Drag on the chart to draw freehand.'
        : interaction.kind === 'erasing'
          ? 'Tap a drawing to erase it.'
          : interaction.kind === 'awaitingText'
            ? 'Enter text to finish the annotation.'
            : interaction.kind === 'placing'
              ? getDrawingToolDefinition(interaction.tool)?.instruction ??
                `Tap the chart to place point ${interaction.anchors.length + 1} of ${interaction.required}.`
              : 'Drawing mode active.';

  if (!instruction) {
    return null;
  }

  return (
    <View style={styles.drawingBanner} accessibilityRole="summary">
      <Text style={styles.drawingBannerText}>{instruction}</Text>
      <Pressable
        style={styles.drawingCancel}
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel="Cancel drawing"
      >
        <Text style={styles.drawingCancelText}>Cancel</Text>
      </Pressable>
    </View>
  );
}

function mergeLatestIntoSeries(
  candles: Candle[],
  latestCandle: Candle | null,
): Candle[] {
  if (!latestCandle) {
    return candles;
  }
  if (candles.length === 0) {
    return [latestCandle];
  }
  const last = candles[candles.length - 1];
  if (latestCandle.time === last.time) {
    if (latestCandle === last) {
      return candles;
    }
    return [...candles.slice(0, -1), latestCandle];
  }
  if (latestCandle.time > last.time) {
    return [...candles, latestCandle];
  }
  return candles;
}

function findPreviousClose(candles: Candle[], time: number): number | undefined {
  for (let i = 0; i < candles.length; i += 1) {
    if (candles[i].time === time) {
      return i > 0 ? candles[i - 1].close : candles[i].open;
    }
  }
  return undefined;
}

function findPreviousCloseForLatest(
  candles: Candle[],
  latest: Candle,
): number | undefined {
  if (candles.length === 0) {
    return latest.open;
  }
  const last = candles[candles.length - 1];
  if (latest.time === last.time) {
    return candles.length > 1 ? candles[candles.length - 2].close : latest.open;
  }
  if (latest.time > last.time) {
    return last.close;
  }
  return findPreviousClose(candles, latest.time) ?? latest.open;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.baseBackground,
  },
  chartArea: {
    flex: 1,
    minHeight: 240,
    // Falls through to TradingChart / WebView texture — no separate solid plate.
    backgroundColor: colors.chartBackground,
  },
  chartSurface: {
    flex: 1,
    minHeight: 200,
  },
  chartTopChrome: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 5,
  },
  drawingBanner: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    paddingLeft: spacing[12],
    paddingRight: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.controlBorder,
    backgroundColor: colors.popupBackground,
  },
  drawingBannerText: {
    ...typography.caption,
    flex: 1,
    color: colors.textPrimary,
  },
  drawingCancel: {
    minWidth: touchTargets.min,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[8],
    borderRadius: radii.sm,
  },
  drawingCancelText: {
    ...typography.smallControl,
    color: colors.accentPrimary,
  },
});
