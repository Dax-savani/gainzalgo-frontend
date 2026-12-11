import { CHART_BACKGROUND_CSS } from '../../chart/chartBackgroundCss';
import { CHART_INTER_FONT_FACE_CSS } from '../../chart/chartFontFaceCss';
import { DRAWING_OVERLAY_RUNTIME } from '../../chart/drawingOverlayRuntime.js';
import { LIGHTWEIGHT_CHARTS_JS } from '../../chart/bundled/lightweightChartsSource';
import { chartAppearance } from '../../constants/chartAppearance';
import { CHART_ZOOM_CONFIG } from '../../constants/chartZoomConfig';
import { TIMEFRAME_SECONDS } from '../../constants/market';
import { colors, fontFamilies } from '../../constants/theme';
import { DRAWING_AUTO_ZOOM_CONFIG } from '../../utils/drawingAutoZoom';

/**
 * Builds a self-contained HTML document with locally inlined Lightweight Charts.
 * No remote CDN requests are made.
 */
export function buildChartHtml(): string {
  const bridgeScript = `
(function () {
  var LightweightCharts = window.LightweightCharts;
  var chart = null;
  var candleSeries = null;
  var volumeSeries = null;
  var ma20Series = null;
  var ma44Series = null;
  var markersApi = null;
  var candleByTime = {};
  var readySent = false;
  var selectionMarker = null;
  var signalMarkers = [];
  var overlayRoot = null;
  var priceSeriesType = 'candles';
  var lastCandleList = [];
  var activeTimeframeSeconds = ${TIMEFRAME_SECONDS['15m']};
  var TIMEFRAME_SECONDS_MAP = ${JSON.stringify(TIMEFRAME_SECONDS)};
  var signalStyle = {
    visible: true,
    showBuy: true,
    showSell: true,
    buyColor: '${chartAppearance.signalBuy}',
    sellColor: '${chartAppearance.signalSell}',
    textColor: '${chartAppearance.signalLabel}',
    size: 'large'
  };
  var ma20Style = {
    visible: true,
    color: '#FACC15',
    lineWidth: 2
  };
  var ma44Style = {
    visible: true,
    color: '#38BDF8',
    lineWidth: 2
  };
  var candleColors = {
    upColor: '${chartAppearance.bullishCandle}',
    downColor: '${chartAppearance.bearishCandle}',
    thinBars: false
  };

  function ensureOverlayRoot() {
    if (overlayRoot) {
      return overlayRoot;
    }
    var wrap = document.getElementById('chart-wrap');
    overlayRoot = document.createElement('div');
    overlayRoot.id = 'signal-overlays';
    overlayRoot.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5;';
    wrap.appendChild(overlayRoot);
    return overlayRoot;
  }

  function signalFontSize(size) {
    if (size === 'small') return '9px';
    if (size === 'medium') return '10px';
    return '11px';
  }

  function renderSelectionMarkers() {
    if (!markersApi) {
      return;
    }
    markersApi.setMarkers(selectionMarker ? [selectionMarker] : []);
  }

  function applyMaSeriesOptions() {
    if (ma20Series) {
      ma20Series.applyOptions({
        visible: ma20Style.visible !== false,
        color: ma20Style.color,
        lineWidth: ma20Style.lineWidth,
        lastValueVisible: false,
        priceLineVisible: false,
        crosshairMarkerVisible: false
      });
    }
    if (ma44Series) {
      ma44Series.applyOptions({
        visible: ma44Style.visible !== false,
        color: ma44Style.color,
        lineWidth: ma44Style.lineWidth,
        lastValueVisible: false,
        priceLineVisible: false,
        crosshairMarkerVisible: false
      });
    }
  }

  function renderSignalOverlays() {
    var root = ensureOverlayRoot();
    root.innerHTML = '';
    if (!chart || !candleSeries || !signalMarkers.length || !signalStyle.visible) {
      return;
    }
    for (var i = 0; i < signalMarkers.length; i += 1) {
      var marker = signalMarkers[i];
      var isBuy = marker.side === 'buy';
      if (isBuy && signalStyle.showBuy === false) {
        continue;
      }
      if (!isBuy && signalStyle.showSell === false) {
        continue;
      }
      var x = chart.timeScale().timeToCoordinate(marker.time);
      var y = candleSeries.priceToCoordinate(marker.price);
      if (x == null || y == null) {
        continue;
      }
      var bg = isBuy ? signalStyle.buyColor : signalStyle.sellColor;
      var el = document.createElement('div');
      el.className = 'signal-callout';
      el.textContent = marker.text || (isBuy ? 'BUY' : 'SELL');
      el.style.background = bg;
      el.style.color = signalStyle.textColor;
      el.style.fontSize = signalFontSize(signalStyle.size);
      el.style.setProperty('--signal-bg', bg);
      // BUY sits below the candle; SELL above.
      var top = isBuy ? y + 8 : y - 28;
      el.style.left = Math.round(x) + 'px';
      el.style.top = Math.round(top) + 'px';
      if (isBuy) {
        el.style.transform = 'translateX(-50%)';
      } else {
        el.style.transform = 'translateX(-50%)';
      }
      root.appendChild(el);
    }
  }

  function barOpenTimes() {
    var times = [];
    for (var i = 0; i < lastCandleList.length; i += 1) {
      if (typeof lastCandleList[i].time === 'number' && isFinite(lastCandleList[i].time)) {
        times.push(lastCandleList[i].time);
      }
    }
    return times;
  }

  function extrapolateUnixTimeFromLogical(logical, barTimes, timeframeSeconds) {
    if (!isFinite(logical) || !isFinite(timeframeSeconds) || timeframeSeconds <= 0 || !barTimes.length) {
      return null;
    }
    var lastIndex = barTimes.length - 1;
    if (logical > lastIndex) {
      return barTimes[lastIndex] + (logical - lastIndex) * timeframeSeconds;
    }
    if (logical < 0) {
      return barTimes[0] + logical * timeframeSeconds;
    }
    var i0 = Math.floor(logical);
    var i1 = Math.min(lastIndex, i0 + 1);
    var t0 = barTimes[i0];
    if (i0 === i1) {
      return t0;
    }
    return t0 + (barTimes[i1] - t0) * (logical - i0);
  }

  function extrapolateLogicalFromUnixTime(time, barTimes, timeframeSeconds) {
    if (!isFinite(time) || !isFinite(timeframeSeconds) || timeframeSeconds <= 0 || !barTimes.length) {
      return null;
    }
    var lastIndex = barTimes.length - 1;
    var firstTime = barTimes[0];
    var lastTime = barTimes[lastIndex];
    if (time > lastTime) {
      return lastIndex + (time - lastTime) / timeframeSeconds;
    }
    if (time < firstTime) {
      return (time - firstTime) / timeframeSeconds;
    }
    var lo = 0;
    var hi = lastIndex;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var midTime = barTimes[mid];
      if (midTime === time) {
        return mid;
      }
      if (midTime < time) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    if (hi < 0) {
      return 0;
    }
    if (lo > lastIndex || hi === lastIndex) {
      return lastIndex;
    }
    var t0 = barTimes[hi];
    var t1 = barTimes[lo];
    if (t1 === t0) {
      return hi;
    }
    return hi + (time - t0) / (t1 - t0);
  }

  /**
   * Map plot X → Unix seconds, including empty future pane (logical > last bar).
   * Does not invent candles for SMA/alerts — drawings only.
   */
  function resolveTimeFromCoordinateX(x) {
    if (!chart || !isFinite(x)) {
      return null;
    }
    var ts = chart.timeScale();
    var native = ts.coordinateToTime(x);
    if (typeof native === 'number' && isFinite(native)) {
      return native;
    }
    var logical = ts.coordinateToLogical(x);
    if (typeof logical !== 'number' || !isFinite(logical)) {
      return null;
    }
    return extrapolateUnixTimeFromLogical(
      logical,
      barOpenTimes(),
      activeTimeframeSeconds
    );
  }

  function resolveCoordinateFromUnixTime(time) {
    if (!chart || typeof time !== 'number' || !isFinite(time)) {
      return null;
    }
    var ts = chart.timeScale();
    var native = ts.timeToCoordinate(time);
    if (typeof native === 'number' && isFinite(native)) {
      return native;
    }
    var barTimes = barOpenTimes();
    var logical = extrapolateLogicalFromUnixTime(
      time,
      barTimes,
      activeTimeframeSeconds
    );
    if (typeof logical !== 'number' || !isFinite(logical)) {
      return null;
    }
    var x = ts.logicalToCoordinate(logical);
    return typeof x === 'number' && isFinite(x) ? x : null;
  }

  // Keep in sync with src/utils/drawingAutoZoom.ts — injected for WebView IIFE.
  var DRAWING_AUTO_ZOOM = ${JSON.stringify(DRAWING_AUTO_ZOOM_CONFIG)};

  function drawingAutoZoomEdgeWidth(plotWidth) {
    if (!isFinite(plotWidth) || plotWidth <= 0) {
      return 0;
    }
    var raw = plotWidth * DRAWING_AUTO_ZOOM.edgeRatio;
    return Math.min(DRAWING_AUTO_ZOOM.edgeMaxPx, Math.max(DRAWING_AUTO_ZOOM.edgeMinPx, raw));
  }

  function drawingAutoZoomStrength(plotX, plotWidth) {
    if (!isFinite(plotX) || !isFinite(plotWidth) || plotWidth <= 0) {
      return 0;
    }
    var edge = drawingAutoZoomEdgeWidth(plotWidth);
    if (edge <= 0) {
      return 0;
    }
    var start = plotWidth - edge;
    if (plotX < start) {
      return 0;
    }
    if (plotX >= plotWidth) {
      return 1;
    }
    return Math.min(1, Math.max(0, (plotX - start) / edge));
  }

  function computeDrawingAutoZoomRange(from, to, barCount, strength, dtMs) {
    if (
      !isFinite(from) || !isFinite(to) || !isFinite(barCount) ||
      !isFinite(strength) || !isFinite(dtMs) ||
      strength <= 0 || dtMs <= 0 || barCount <= 0
    ) {
      return null;
    }
    var clampedStrength = Math.min(1, Math.max(0, strength));
    var delta = Math.min(
      DRAWING_AUTO_ZOOM.maxBarsPerFrame,
      (DRAWING_AUTO_ZOOM.barsPerSecond * dtMs) / 1000 * clampedStrength
    );
    if (delta <= 0) {
      return null;
    }
    var lastIndex = barCount - 1;
    var span = Math.max(to - from, 1);
    var nextTo = to + delta;
    var nextFrom = from;
    var minTo = lastIndex + DRAWING_AUTO_ZOOM.minFuturePadBars;
    if (nextTo < minTo) {
      nextTo = minTo;
    }
    var nextSpan = nextTo - nextFrom;
    if (nextSpan > DRAWING_AUTO_ZOOM.maxVisibleLogicalBars) {
      nextFrom = nextTo - DRAWING_AUTO_ZOOM.maxVisibleLogicalBars;
      nextSpan = DRAWING_AUTO_ZOOM.maxVisibleLogicalBars;
    }
    if (nextSpan < span) {
      nextFrom = nextTo - span;
    }
    if (Math.abs(nextFrom - from) < 1e-6 && Math.abs(nextTo - to) < 1e-6) {
      return null;
    }
    return { from: nextFrom, to: nextTo };
  }

  function drawingModeAllowsAutoZoom(mode, hasActiveEditPointer) {
    if (mode === 'placing') {
      return true;
    }
    if (mode === 'editing' || hasActiveEditPointer) {
      return true;
    }
    return false;
  }

${DRAWING_OVERLAY_RUNTIME}

  function applyAppearance(appearance) {
    if (!appearance || !chart || !candleSeries) {
      return;
    }
    if (appearance.candles) {
      candleColors.upColor = appearance.candles.upColor || candleColors.upColor;
      candleColors.downColor = appearance.candles.downColor || candleColors.downColor;
      candleColors.thinBars = !!appearance.candles.thinBars;
      var candleOpts = {
        upColor: candleColors.upColor,
        downColor: candleColors.downColor,
        borderUpColor: appearance.candles.borderUpColor || candleColors.upColor,
        borderDownColor: appearance.candles.borderDownColor || candleColors.downColor,
        wickUpColor: appearance.candles.wickUpColor || candleColors.upColor,
        wickDownColor: appearance.candles.wickDownColor || candleColors.downColor
      };
      if (priceSeriesType === 'bars') {
        candleOpts.thinBars = candleColors.thinBars;
      }
      if (priceSeriesType === 'area') {
        candleSeries.applyOptions({
          lineColor: candleColors.upColor,
          topColor: candleColors.upColor + '66',
          bottomColor: candleColors.upColor + '00'
        });
      } else {
        candleSeries.applyOptions(candleOpts);
      }
      if (appearance.candles.priceFormat) {
        candleSeries.applyOptions({ priceFormat: appearance.candles.priceFormat });
      }
    }
    if (appearance.grid) {
      chart.applyOptions({
        grid: {
          vertLines: appearance.grid.vertLines || undefined,
          horzLines: appearance.grid.horzLines || undefined
        }
      });
    }
    if (appearance.crosshair) {
      chart.applyOptions({
        crosshair: {
          vertLine: appearance.crosshair.vertLine || undefined,
          horzLine: appearance.crosshair.horzLine || undefined
        }
      });
    }
    if (appearance.rightPriceScale) {
      chart.applyOptions({
        rightPriceScale: appearance.rightPriceScale
      });
    }
    if (appearance.timeScale) {
      chart.applyOptions({
        timeScale: appearance.timeScale
      });
    }
    if (typeof appearance.lastValueVisible === 'boolean' || typeof appearance.priceLineVisible === 'boolean') {
      candleSeries.applyOptions({
        lastValueVisible: appearance.lastValueVisible !== false,
        priceLineVisible: appearance.priceLineVisible !== false
      });
    }
    if (volumeSeries && typeof appearance.volumeVisible === 'boolean') {
      volumeSeries.applyOptions({ visible: appearance.volumeVisible });
    }
    if (appearance.signals) {
      signalStyle = {
        visible: appearance.signals.visible !== false,
        showBuy: appearance.signals.showBuy !== false,
        showSell: appearance.signals.showSell !== false,
        buyColor: appearance.signals.buyColor || signalStyle.buyColor,
        sellColor: appearance.signals.sellColor || signalStyle.sellColor,
        textColor: appearance.signals.textColor || signalStyle.textColor,
        size: appearance.signals.size || signalStyle.size
      };
      renderSignalOverlays();
    }
    if (appearance.ma20) {
      ma20Style = {
        visible: appearance.ma20.visible !== false,
        color: appearance.ma20.color || ma20Style.color,
        lineWidth: appearance.ma20.lineWidth || ma20Style.lineWidth
      };
    }
    if (appearance.ma44) {
      ma44Style = {
        visible: appearance.ma44.visible !== false,
        color: appearance.ma44.color || ma44Style.color,
        lineWidth: appearance.ma44.lineWidth || ma44Style.lineWidth
      };
    }
    if (appearance.ma20 || appearance.ma44) {
      applyMaSeriesOptions();
    }
    if (typeof appearance.backgroundImageOpacity === 'number') {
      var bg = document.getElementById('chart-bg');
      if (bg) {
        bg.style.opacity = String(
          Math.min(1, Math.max(0.2, appearance.backgroundImageOpacity))
        );
      }
    }
    // Price-scale mode and margins change coordinates immediately — flush now.
    flushDrawingsRender();
  }

  function renderMarkers() {
    renderSelectionMarkers();
    renderSignalOverlays();
    invalidateDrawings();
  }

  function post(message) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify(message));
    }
  }

  function toCandleData(candles) {
    return candles.map(function (c) {
      return {
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close
      };
    });
  }

  function toPriceSeriesData(candles) {
    if (priceSeriesType === 'area') {
      return candles.map(function (c) {
        return { time: c.time, value: c.close };
      });
    }
    return toCandleData(candles);
  }

  function toPricePoint(candle) {
    if (priceSeriesType === 'area') {
      return { time: candle.time, value: candle.close };
    }
    return {
      time: candle.time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close
    };
  }

  function toVolumeData(candles) {
    return candles.map(function (c) {
      return {
        time: c.time,
        value: c.volume,
        color: c.close >= c.open ? '${chartAppearance.bullishCandle}66' : '${chartAppearance.bearishCandle}66'
      };
    });
  }

  function createPriceSeries(type) {
    if (type === 'bars') {
      return chart.addSeries(LightweightCharts.BarSeries, {
        upColor: candleColors.upColor,
        downColor: candleColors.downColor,
        openVisible: true,
        thinBars: candleColors.thinBars,
        priceLineVisible: true,
        lastValueVisible: true
      });
    }
    if (type === 'area') {
      return chart.addSeries(LightweightCharts.AreaSeries, {
        lineColor: candleColors.upColor,
        topColor: candleColors.upColor + '66',
        bottomColor: candleColors.upColor + '00',
        lineWidth: 2,
        priceLineVisible: true,
        lastValueVisible: true
      });
    }
    return chart.addSeries(LightweightCharts.CandlestickSeries, {
      upColor: candleColors.upColor,
      downColor: candleColors.downColor,
      borderVisible: false,
      wickUpColor: candleColors.upColor,
      wickDownColor: candleColors.downColor,
      priceLineVisible: true,
      lastValueVisible: true
    });
  }

  function applyPriceSeriesType(type) {
    var next = type === 'bars' || type === 'area' ? type : 'candles';
    if (!chart) {
      priceSeriesType = next;
      return;
    }
    if (candleSeries && priceSeriesType === next) {
      return;
    }
    if (candleSeries) {
      chart.removeSeries(candleSeries);
      candleSeries = null;
      markersApi = null;
      drawingSyncPrimitive = null;
    }
    priceSeriesType = next;
    candleSeries = createPriceSeries(priceSeriesType);
    if (LightweightCharts.createSeriesMarkers) {
      markersApi = LightweightCharts.createSeriesMarkers(candleSeries, []);
    }
    attachDrawingSyncPrimitive();
    if (lastCandleList.length > 0) {
      candleSeries.setData(toPriceSeriesData(lastCandleList));
    }
    syncDrawings(lastDrawings);
    renderMarkers();
  }

  function indexCandles(candles) {
    candleByTime = {};
    for (var i = 0; i < candles.length; i += 1) {
      candleByTime[candles[i].time] = candles[i];
    }
  }

  function resolveCandle(time) {
    if (time == null) {
      return null;
    }
    return candleByTime[time] || null;
  }

  var lastRangeChangeAt = 0;
  var applyingRange = false;
  var userDetached = false;
  var TARGET_BARS = 48;
  var RIGHT_PAD = ${chartAppearance.rightOffsetBars};

  function resetPriceScaleAuto() {
    if (!candleSeries || typeof candleSeries.priceScale !== 'function') {
      return;
    }
    try {
      candleSeries.priceScale().setAutoScale(true);
    } catch (e) {}
    invalidateDrawings();
  }

  function applyDataView(view, barCount) {
    if (!chart || barCount <= 0) {
      return;
    }
    var mode = view || 'preserve';
    if (mode === 'preserve') {
      return;
    }

    var ts = chart.timeScale();
    applyingRange = true;
    try {
      if (mode === 'reset') {
        userDetached = false;
        var windowBars = Math.min(TARGET_BARS, barCount);
        ts.setVisibleLogicalRange({
          from: barCount - windowBars,
          to: barCount - 1 + RIGHT_PAD
        });
        // Fresh dataset / TF / live restore: return to auto-fitted price scale.
        resetPriceScaleAuto();
        return;
      }

      // follow: only auto-scroll when the user has not detached historically
      if (userDetached) {
        return;
      }
      var logical = ts.getVisibleLogicalRange();
      if (!logical) {
        var fallbackBars = Math.min(TARGET_BARS, barCount);
        ts.setVisibleLogicalRange({
          from: barCount - fallbackBars,
          to: barCount - 1 + RIGHT_PAD
        });
        return;
      }
      var width = Math.max(logical.to - logical.from, 8);
      var latest = barCount - 1;
      if (logical.to < latest + 1) {
        ts.setVisibleLogicalRange({
          from: latest + RIGHT_PAD - width,
          to: latest + RIGHT_PAD
        });
      }
    } finally {
      applyingRange = false;
    }
  }

  function ensureChart() {
    if (chart) {
      return;
    }
    var container = document.getElementById('chart');
    chart = LightweightCharts.createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { color: '${chartAppearance.canvasBackground}' },
        textColor: '${chartAppearance.textColor}',
        fontSize: 11,
        fontFamily: '${fontFamilies.interCss}',
        attributionLogo: false
      },
      localization: {
        priceFormatter: function (price) {
          if (typeof price !== 'number' || !isFinite(price)) {
            return '';
          }
          var abs = Math.abs(price);
          var digits = abs >= 1000 ? 2 : abs >= 1 ? 2 : 4;
          return price.toLocaleString('en-US', {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits
          });
        }
      },
      grid: {
        vertLines: { color: '${chartAppearance.gridlines}', style: 0 },
        horzLines: { color: '${chartAppearance.gridlines}', style: 0 }
      },
      crosshair: {
        mode: LightweightCharts.CrosshairMode.Normal,
        vertLine: {
          color: '${chartAppearance.crosshair}',
          width: 1,
          style: ${chartAppearance.crosshairStyle},
          labelBackgroundColor: '${colors.backgroundSecondary}'
        },
        horzLine: {
          color: '${chartAppearance.crosshair}',
          width: 1,
          style: ${chartAppearance.crosshairStyle},
          labelBackgroundColor: '${colors.backgroundSecondary}'
        }
      },
      rightPriceScale: {
        borderColor: '${chartAppearance.borderColor}',
        scaleMargins: {
          top: ${chartAppearance.scaleMargins.top},
          bottom: ${chartAppearance.scaleMargins.bottom}
        }
      },
      timeScale: {
        borderColor: '${chartAppearance.borderColor}',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: ${chartAppearance.rightOffsetBars},
        barSpacing: ${CHART_ZOOM_CONFIG.timeScale.barSpacing},
        minBarSpacing: ${CHART_ZOOM_CONFIG.timeScale.minBarSpacing},
        maxBarSpacing: ${CHART_ZOOM_CONFIG.timeScale.maxBarSpacing}
      },
      // vertTouchDrag MUST be true on Android: when false, LWC treats price-axis
      // vertical touches as page scroll and blocks price-scale zoom (#1445/#1775).
      handleScroll: {
        mouseWheel: ${CHART_ZOOM_CONFIG.handleScroll.mouseWheel},
        pressedMouseMove: ${CHART_ZOOM_CONFIG.handleScroll.pressedMouseMove},
        horzTouchDrag: ${CHART_ZOOM_CONFIG.handleScroll.horzTouchDrag},
        vertTouchDrag: ${CHART_ZOOM_CONFIG.handleScroll.vertTouchDrag}
      },
      handleScale: {
        mouseWheel: ${CHART_ZOOM_CONFIG.handleScale.mouseWheel},
        pinch: ${CHART_ZOOM_CONFIG.handleScale.pinch},
        axisPressedMouseMove: {
          time: ${CHART_ZOOM_CONFIG.handleScale.axisPressedMouseMove.time},
          price: ${CHART_ZOOM_CONFIG.handleScale.axisPressedMouseMove.price}
        },
        axisDoubleClickReset: {
          time: ${CHART_ZOOM_CONFIG.handleScale.axisDoubleClickReset.time},
          price: ${CHART_ZOOM_CONFIG.handleScale.axisDoubleClickReset.price}
        }
      }
    });

    // Temporary interaction lock during placement/edit — restores CHART_ZOOM_CONFIG
    // defaults without mutating that constant.
    var chartInteractionDefaults = {
      handleScroll: {
        mouseWheel: ${CHART_ZOOM_CONFIG.handleScroll.mouseWheel},
        pressedMouseMove: ${CHART_ZOOM_CONFIG.handleScroll.pressedMouseMove},
        horzTouchDrag: ${CHART_ZOOM_CONFIG.handleScroll.horzTouchDrag},
        vertTouchDrag: ${CHART_ZOOM_CONFIG.handleScroll.vertTouchDrag}
      },
      handleScale: {
        mouseWheel: ${CHART_ZOOM_CONFIG.handleScale.mouseWheel},
        pinch: ${CHART_ZOOM_CONFIG.handleScale.pinch},
        axisPressedMouseMove: {
          time: ${CHART_ZOOM_CONFIG.handleScale.axisPressedMouseMove.time},
          price: ${CHART_ZOOM_CONFIG.handleScale.axisPressedMouseMove.price}
        },
        axisDoubleClickReset: {
          time: ${CHART_ZOOM_CONFIG.handleScale.axisDoubleClickReset.time},
          price: ${CHART_ZOOM_CONFIG.handleScale.axisDoubleClickReset.price}
        }
      }
    };
    var chartInteractionLocked = {
      handleScroll: {
        mouseWheel: false,
        pressedMouseMove: false,
        horzTouchDrag: false,
        vertTouchDrag: false
      },
      handleScale: {
        mouseWheel: false,
        pinch: false,
        axisPressedMouseMove: { time: false, price: false },
        axisDoubleClickReset: {
          time: ${CHART_ZOOM_CONFIG.handleScale.axisDoubleClickReset.time},
          price: ${CHART_ZOOM_CONFIG.handleScale.axisDoubleClickReset.price}
        }
      }
    };
    var chartInteractionLockActive = false;
    function syncChartInteractionForDrawingMode(mode) {
      if (!chart) {
        return;
      }
      var lock =
        mode === 'placing' ||
        mode === 'editing' ||
        mode === 'freehand' ||
        mode === 'awaitingText' ||
        mode === 'measurePreview';
      if (lock === chartInteractionLockActive) {
        return;
      }
      chartInteractionLockActive = lock;
      chart.applyOptions(lock ? chartInteractionLocked : chartInteractionDefaults);
    }
    window.__GAINZALGO_SYNC_CHART_INTERACTION__ = syncChartInteractionForDrawingMode;

    candleSeries = createPriceSeries(priceSeriesType);
    attachDrawingSyncPrimitive();

    ma20Series = chart.addSeries(LightweightCharts.LineSeries, {
      color: ma20Style.color,
      lineWidth: ma20Style.lineWidth,
      lastValueVisible: false,
      priceLineVisible: false,
      crosshairMarkerVisible: false,
      visible: ma20Style.visible
    });
    ma44Series = chart.addSeries(LightweightCharts.LineSeries, {
      color: ma44Style.color,
      lineWidth: ma44Style.lineWidth,
      lastValueVisible: false,
      priceLineVisible: false,
      crosshairMarkerVisible: false,
      visible: ma44Style.visible
    });

    volumeSeries = chart.addSeries(LightweightCharts.HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
      lastValueVisible: false,
      priceLineVisible: false,
      visible: ${chartAppearance.volumeEnabled ? 'true' : 'false'}
    });

    if (LightweightCharts.createSeriesMarkers) {
      markersApi = LightweightCharts.createSeriesMarkers(candleSeries, []);
    }

    chart.priceScale('volume').applyOptions({
      scaleMargins: {
        top: ${chartAppearance.volumeScaleMargins.top},
        bottom: ${chartAppearance.volumeScaleMargins.bottom}
      }
    });

    chart.subscribeCrosshairMove(function (param) {
      updateCursorFromCrosshair(param);
      if (!param || !param.point) {
        post({ type: 'crosshairMove', time: null, price: null, candle: null });
        return;
      }
      var time =
        param.time != null && typeof param.time === 'number'
          ? param.time
          : resolveTimeFromCoordinateX(param.point.x);
      var price = null;
      if (candleSeries && typeof candleSeries.coordinateToPrice === 'function') {
        var crossPrice = candleSeries.coordinateToPrice(param.point.y);
        if (typeof crossPrice === 'number' && isFinite(crossPrice)) {
          price = crossPrice;
        }
      }
      if (time == null && price == null) {
        post({ type: 'crosshairMove', time: null, price: null, candle: null });
        return;
      }
      post({
        type: 'crosshairMove',
        time: time,
        price: price,
        candle: resolveCandle(time)
      });
    });

    chart.subscribeClick(function (param) {
      // Ignore clicks that arrive while the user is still scrolling/zooming.
      if (Date.now() - lastRangeChangeAt < 280) {
        return;
      }
      var time =
        param && param.time != null && typeof param.time === 'number'
          ? param.time
          : null;
      if (time == null && param && param.point) {
        time = resolveTimeFromCoordinateX(param.point.x);
      }
      var price = null;
      if (param && param.point && candleSeries && typeof candleSeries.coordinateToPrice === 'function') {
        var resolved = candleSeries.coordinateToPrice(param.point.y);
        if (typeof resolved === 'number' && isFinite(resolved)) {
          price = resolved;
        }
      }
      var candle = resolveCandle(time);
      post({
        type: 'chartClick',
        time: time,
        price: price,
        candle: candle
      });
      // Candle selection / Replay start only when a real bar exists.
      if (candle) {
        post({
          type: 'candleSelect',
          time: time,
          candle: candle
        });
      }
    });

    chart.timeScale().subscribeVisibleLogicalRangeChange(function () {
      renderSignalOverlays();
      invalidateDrawings();
      if (applyingRange) {
        return;
      }
      lastRangeChangeAt = Date.now();
      var logical = chart.timeScale().getVisibleLogicalRange();
      if (!logical) {
        return;
      }
      // Treat a leftward scroll away from the tip as user detachment.
      var bars = Object.keys(candleByTime).length;
      if (bars > 0 && logical.to < bars - 1) {
        userDetached = true;
      }
    });

    window.addEventListener('resize', function () {
      if (!chart) {
        return;
      }
      var el = document.getElementById('chart');
      chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
      renderSignalOverlays();
      invalidateDrawings();
    });
  }

  function handleMessage(message) {
    try {
      ensureChart();
      if (!message || !message.type) {
        return;
      }

      if (message.type === 'setChartType') {
        applyPriceSeriesType(message.chartType);
        return;
      }

      if (message.type === 'setData') {
        var candles = Array.isArray(message.candles) ? message.candles : [];
        lastCandleList = candles.slice();
        if (message.timeframe && TIMEFRAME_SECONDS_MAP[message.timeframe]) {
          activeTimeframeSeconds = TIMEFRAME_SECONDS_MAP[message.timeframe];
        }
        indexCandles(candles);
        candleSeries.setData(toPriceSeriesData(candles));
        volumeSeries.setData(toVolumeData(candles));
        applyDataView(message.view, candles.length);
        // Structural data load: flush so anchors remap before paint settles.
        flushDrawingsRender();
        return;
      }

      if (message.type === 'updateCandle' && message.candle) {
        candleByTime[message.candle.time] = message.candle;
        if (
          lastCandleList.length > 0 &&
          lastCandleList[lastCandleList.length - 1].time === message.candle.time
        ) {
          lastCandleList[lastCandleList.length - 1] = message.candle;
        } else {
          lastCandleList.push(message.candle);
        }
        candleSeries.update(toPricePoint(message.candle));
        volumeSeries.update({
          time: message.candle.time,
          value: message.candle.volume,
          color: message.candle.close >= message.candle.open
            ? '${chartAppearance.bullishCandle}66'
            : '${chartAppearance.bearishCandle}66'
        });
        // Auto price-scale shifts are covered by the series primitive + rAF coalesce.
        // Keep a coalesced invalidate so paused charts without primitive ticks still sync.
        invalidateDrawings();
        return;
      }

      if (message.type === 'appendCandle' && message.candle) {
        candleByTime[message.candle.time] = message.candle;
        lastCandleList.push(message.candle);
        candleSeries.update(toPricePoint(message.candle));
        volumeSeries.update({
          time: message.candle.time,
          value: message.candle.volume,
          color: message.candle.close >= message.candle.open
            ? '${chartAppearance.bullishCandle}66'
            : '${chartAppearance.bearishCandle}66'
        });
        invalidateDrawings();
        return;
      }

      if (message.type === 'reset') {
        candleByTime = {};
        lastCandleList = [];
        candleSeries.setData([]);
        volumeSeries.setData([]);
        if (ma20Series) {
          ma20Series.setData([]);
        }
        if (ma44Series) {
          ma44Series.setData([]);
        }
        selectionMarker = null;
        signalMarkers = [];
        renderMarkers();
        return;
      }

      if (message.type === 'setSelectionMarker') {
        if (message.time == null) {
          selectionMarker = null;
        } else {
          selectionMarker = {
            time: message.time,
            position: 'aboveBar',
            color: '${colors.accentGreen}',
            shape: 'arrowDown',
            text: 'Start'
          };
        }
        renderMarkers();
        return;
      }

      if (message.type === 'setSignalMarkers') {
        var incoming = Array.isArray(message.markers) ? message.markers : [];
        signalMarkers = incoming.map(function (marker) {
          var candle = candleByTime[marker.time];
          var fallbackPrice = candle
            ? marker.side === 'buy'
              ? candle.low
              : candle.high
            : marker.price;
          return {
            time: marker.time,
            side: marker.side,
            text: marker.text || (marker.side === 'buy' ? 'BUY' : 'SELL'),
            price:
              typeof marker.price === 'number'
                ? marker.price
                : typeof fallbackPrice === 'number'
                  ? fallbackPrice
                  : 0
          };
        });
        renderMarkers();
        return;
      }

      if (message.type === 'setMaSeries') {
        var maPayload = message.series || {};
        var ma20Points = Array.isArray(maPayload.ma20) ? maPayload.ma20 : [];
        var ma44Points = Array.isArray(maPayload.ma44) ? maPayload.ma44 : [];
        if (ma20Series) {
          ma20Series.setData(
            ma20Points
              .filter(function (point) {
                return (
                  point &&
                  typeof point.time === 'number' &&
                  typeof point.value === 'number' &&
                  isFinite(point.value)
                );
              })
              .map(function (point) {
                return { time: point.time, value: point.value };
              })
          );
        }
        if (ma44Series) {
          ma44Series.setData(
            ma44Points
              .filter(function (point) {
                return (
                  point &&
                  typeof point.time === 'number' &&
                  typeof point.value === 'number' &&
                  isFinite(point.value)
                );
              })
              .map(function (point) {
                return { time: point.time, value: point.value };
              })
          );
        }
        applyMaSeriesOptions();
        return;
      }

      if (message.type === 'resize') {
        chart.applyOptions({
          width: message.width || document.getElementById('chart').clientWidth,
          height: message.height || document.getElementById('chart').clientHeight
        });
        return;
      }

      if (message.type === 'applyAppearance') {
        applyAppearance(message.appearance);
        return;
      }

      if (message.type === 'setDrawings') {
        syncDrawings(Array.isArray(message.drawings) ? message.drawings : []);
        return;
      }

      if (message.type === 'setDrawingSelection') {
        setDrawingSelection(
          message.selectedId == null ? null : message.selectedId,
          message.preview == null ? null : message.preview
        );
        return;
      }

      if (message.type === 'hitTestDrawing') {
        hitTestDrawing(message.time, message.price);
        return;
      }

      if (message.type === 'setDrawingMode') {
        setDrawingMode(message.mode);
        if (typeof window.__GAINZALGO_SYNC_CHART_INTERACTION__ === 'function') {
          window.__GAINZALGO_SYNC_CHART_INTERACTION__(message.mode);
        }
        return;
      }

      if (message.type === 'setCursorMode') {
        setCursorMode(message.mode);
        return;
      }

      if (message.type === 'resetPriceScale') {
        resetPriceScaleAuto();
        return;
      }
    } catch (error) {
      post({
        type: 'error',
        message: error && error.message ? error.message : 'Chart bridge error'
      });
    }
  }

  window.__GAINZALGO_CHART__ = {
    handleMessage: handleMessage
  };

  function onNativeMessage(event) {
    try {
      var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      handleMessage(data);
    } catch (error) {
      post({
        type: 'error',
        message: error && error.message ? error.message : 'Invalid chart message'
      });
    }
  }

  document.addEventListener('message', onNativeMessage);
  window.addEventListener('message', onNativeMessage);

  try {
    ensureChart();
    if (!readySent) {
      readySent = true;
      post({ type: 'ready' });
    }
  } catch (error) {
    post({
      type: 'error',
      message: error && error.message ? error.message : 'Failed to create chart'
    });
  }
})();
`;

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
    />
    <style>
      ${CHART_INTER_FONT_FACE_CSS}
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: ${chartAppearance.background};
        overflow: hidden;
        touch-action: none;
        font-family: '${fontFamilies.interCss}', system-ui, sans-serif;
      }
      #chart-wrap {
        position: relative;
        width: 100%;
        height: 100%;
        background-color: ${chartAppearance.background};
      }
      #chart-bg {
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        opacity: ${chartAppearance.backgroundOpacity};
        ${CHART_BACKGROUND_CSS}
      }
      #chart {
        position: relative;
        z-index: 1;
        width: 100%;
        height: 100%;
        background: transparent;
      }
      .signal-callout {
        position: absolute;
        transform: translateX(-50%);
        padding: 2px 7px;
        border-radius: 4px;
        font-family: '${fontFamilies.interCss}', system-ui, sans-serif;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.4px;
        line-height: 14px;
        white-space: nowrap;
        color: ${chartAppearance.signalLabel};
        box-shadow: 0 1px 2px rgba(0,0,0,0.35);
      }
    </style>
  </head>
  <body>
    <div id="chart-wrap">
      <div id="chart-bg" aria-hidden="true"></div>
      <div id="chart"></div>
    </div>
    <script>${LIGHTWEIGHT_CHARTS_JS}</script>
    <script>${bridgeScript}</script>
  </body>
</html>`;
}
