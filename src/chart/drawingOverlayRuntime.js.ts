/**
 * Plain JavaScript injected into the chart WebView IIFE.
 *
 * This code intentionally has no TypeScript syntax and closes over the chart,
 * candleSeries, and post variables declared by chartHtml.ts.
 */
export const DRAWING_OVERLAY_RUNTIME = `
  var drawingOverlayRoot = null;
  var drawingSvg = null;
  var drawingCapture = null;
  var cursorMarkerLayer = null;
  var drawingMode = 'idle';
  var cursorMode = 'cursor';
  var lastDrawings = [];
  var drawingHitGeometry = [];
  var activeFreehandPointer = null;
  var drawingRenderFrame = null;
  var drawingSyncPrimitive = null;
  var lastCursorMarker = null;
  var lastDrawingsFingerprint = '';
  var lastRenderMeta = { unresolved: 0, rendered: 0, total: 0 };
  var selectedDrawingId = null;
  var previewDrawing = null;
  var activeDrawingPointer = null;
  var drawingPointerMoved = false;
  var drawingPointerOrigin = null;
  var drawingPointerTarget = null;
  var multiTouchSuppress = false;
  var trackedTouchIds = {};
  var lastAbortPoint = { time: null, price: null };
  var HANDLE_HIT_RADIUS = 18;
  var TAP_SLOP_PX = 10;
  var autoZoomRaf = null;
  var autoZoomActive = false;
  var autoZoomStrength = 0;
  var autoZoomLastTs = 0;
  var autoZoomLastClient = null;
  var autoZoomApplying = false;

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgNode(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (attrs[key] != null) {
          node.setAttribute(key, String(attrs[key]));
        }
      });
    }
    return node;
  }

  function finiteNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  function invalidateDrawings() {
    if (drawingRenderFrame != null) return;
    drawingRenderFrame = requestAnimationFrame(function () {
      drawingRenderFrame = null;
      renderDrawings();
    });
  }

  function flushDrawingsRender() {
    if (drawingRenderFrame != null) {
      cancelAnimationFrame(drawingRenderFrame);
      drawingRenderFrame = null;
    }
    renderDrawings();
  }

  function ensureDrawingOverlayRoot() {
    if (drawingOverlayRoot) {
      layoutOverlayToPane();
      return drawingOverlayRoot;
    }
    var wrap = document.getElementById('chart-wrap');
    drawingOverlayRoot = document.createElement('div');
    drawingOverlayRoot.id = 'drawing-overlays';
    // Pane-aligned + overflow:hidden — never paint over price/time axes.
    drawingOverlayRoot.style.cssText =
      'position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;overflow:hidden;z-index:4;';

    drawingSvg = svgNode('svg', {
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'none'
    });
    drawingSvg.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden;';
    drawingOverlayRoot.appendChild(drawingSvg);

    cursorMarkerLayer = svgNode('svg', {
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'none'
    });
    cursorMarkerLayer.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden;';
    drawingOverlayRoot.appendChild(cursorMarkerLayer);

    drawingCapture = document.createElement('div');
    drawingCapture.setAttribute('aria-hidden', 'true');
    drawingCapture.style.cssText =
      'position:absolute;left:0;top:0;right:0;bottom:0;background:transparent;pointer-events:none;touch-action:none;';
    drawingOverlayRoot.appendChild(drawingCapture);
    installFreehandListeners();
    installMultiTouchGuards();

    wrap.appendChild(drawingOverlayRoot);
    layoutOverlayToPane();
    return drawingOverlayRoot;
  }

  function readPlotPaneMetrics() {
    var leftW = 0;
    var rightW = 0;
    var timeH = 0;
    var paneWidth = null;
    var paneHeight = null;
    if (!chart) {
      return { leftW: 0, rightW: 0, timeH: 0, paneWidth: null, paneHeight: null };
    }
    try {
      var pane = typeof chart.paneSize === 'function' ? chart.paneSize(0) : null;
      if (pane && finiteNumber(pane.width)) paneWidth = pane.width;
      if (pane && finiteNumber(pane.height)) paneHeight = pane.height;
    } catch (ePane) {}
    try {
      leftW = chart.priceScale('left').width() || 0;
    } catch (eLeft) {}
    try {
      rightW = chart.priceScale('right').width() || 0;
    } catch (eRight) {}
    try {
      timeH = chart.timeScale().height() || 0;
    } catch (eTime) {}
    return {
      leftW: leftW,
      rightW: rightW,
      timeH: timeH,
      paneWidth: paneWidth,
      paneHeight: paneHeight
    };
  }

  function layoutOverlayToPane() {
    if (!drawingOverlayRoot) {
      return;
    }
    var metrics = readPlotPaneMetrics();
    drawingOverlayRoot.style.left = metrics.leftW + 'px';
    drawingOverlayRoot.style.top = '0px';
    drawingOverlayRoot.style.right = metrics.rightW + 'px';
    drawingOverlayRoot.style.bottom = metrics.timeH + 'px';
    drawingOverlayRoot.style.width =
      metrics.paneWidth != null ? metrics.paneWidth + 'px' : 'auto';
    drawingOverlayRoot.style.height =
      metrics.paneHeight != null ? metrics.paneHeight + 'px' : 'auto';
    if (drawingCapture) {
      drawingCapture.style.left = '0px';
      drawingCapture.style.top = '0px';
      drawingCapture.style.right = '0px';
      drawingCapture.style.bottom = '0px';
      drawingCapture.style.width = '100%';
      drawingCapture.style.height = '100%';
    }
  }

  function drawingOverlayShouldCapturePointers(mode) {
    // Freehand alone uses the pane capture layer. Selection + editing stay
    // capture-free so LWC keeps pinch/pan; drags use the wrap hit router.
    return mode === 'freehand';
  }

  function drawingOverlayShouldRouteSelectedHits(mode) {
    return mode === 'selected';
  }

  function drawingOverlayIsEditing(mode) {
    return mode === 'editing';
  }

  function layoutCaptureToPane() {
    layoutOverlayToPane();
  }

  function syncCapturePointerEvents() {
    if (!drawingCapture) {
      return;
    }
    layoutOverlayToPane();
    var capture =
      !multiTouchSuppress && drawingOverlayShouldCapturePointers(drawingMode);
    drawingCapture.style.pointerEvents = capture ? 'auto' : 'none';
  }

  function stopDrawingAutoZoom() {
    autoZoomActive = false;
    autoZoomStrength = 0;
    autoZoomLastTs = 0;
    if (autoZoomRaf != null) {
      cancelAnimationFrame(autoZoomRaf);
      autoZoomRaf = null;
    }
  }

  function republishPointerAfterAutoZoom() {
    if (!autoZoomLastClient || !chart || !candleSeries) {
      return;
    }
    var clientX = autoZoomLastClient.x;
    var clientY = autoZoomLastClient.y;
    if (activeDrawingPointer != null && drawingPointerTarget) {
      var editPoint = chartPointFromClientOnWrap(clientX, clientY);
      lastAbortPoint = { time: editPoint.time, price: editPoint.price };
      postDrawingPointer('move', editPoint, drawingPointerTarget, true);
      return;
    }
    if (drawingMode === 'placing') {
      var placePoint = chartPointFromClientOnWrap(clientX, clientY);
      lastAbortPoint = { time: placePoint.time, price: placePoint.price };
      var candle =
        typeof resolveCandle === 'function' ? resolveCandle(placePoint.time) : null;
      post({
        type: 'crosshairMove',
        time: placePoint.time,
        price: placePoint.price,
        candle: candle
      });
    }
  }

  function tickDrawingAutoZoom(now) {
    autoZoomRaf = null;
    if (!autoZoomActive || !chart || autoZoomStrength <= 0) {
      stopDrawingAutoZoom();
      return;
    }
    var allows =
      typeof drawingModeAllowsAutoZoom === 'function'
        ? drawingModeAllowsAutoZoom(drawingMode, activeDrawingPointer != null)
        : drawingMode === 'placing' || activeDrawingPointer != null;
    if (!allows) {
      stopDrawingAutoZoom();
      return;
    }
    var ts = chart.timeScale();
    var logical = ts.getVisibleLogicalRange();
    if (!logical || !finiteNumber(logical.from) || !finiteNumber(logical.to)) {
      stopDrawingAutoZoom();
      return;
    }
    var dtMs = autoZoomLastTs > 0 ? Math.min(48, Math.max(0, now - autoZoomLastTs)) : 16;
    autoZoomLastTs = now;
    var barCount =
      typeof lastCandleList !== 'undefined' && Array.isArray(lastCandleList)
        ? lastCandleList.length
        : 0;
    if (barCount <= 0 || typeof computeDrawingAutoZoomRange !== 'function') {
      stopDrawingAutoZoom();
      return;
    }
    var next = computeDrawingAutoZoomRange(
      logical.from,
      logical.to,
      barCount,
      autoZoomStrength,
      dtMs
    );
    if (!next) {
      autoZoomRaf = requestAnimationFrame(tickDrawingAutoZoom);
      return;
    }
    autoZoomApplying = true;
    if (typeof applyingRange !== 'undefined') {
      applyingRange = true;
    }
    try {
      ts.setVisibleLogicalRange(next);
    } catch (eZoom) {
      stopDrawingAutoZoom();
      return;
    } finally {
      autoZoomApplying = false;
      if (typeof applyingRange !== 'undefined') {
        applyingRange = false;
      }
    }
    republishPointerAfterAutoZoom();
    layoutOverlayToPane();
    invalidateDrawings();
    autoZoomRaf = requestAnimationFrame(tickDrawingAutoZoom);
  }

  function noteDrawingAutoZoomPointer(plotX, clientX, clientY) {
    var allows =
      typeof drawingModeAllowsAutoZoom === 'function'
        ? drawingModeAllowsAutoZoom(drawingMode, activeDrawingPointer != null)
        : drawingMode === 'placing' || activeDrawingPointer != null;
    if (!allows) {
      stopDrawingAutoZoom();
      return;
    }
    var size = drawingSize();
    var strength =
      typeof drawingAutoZoomStrength === 'function'
        ? drawingAutoZoomStrength(plotX, size.width)
        : 0;
    if (finiteNumber(clientX) && finiteNumber(clientY)) {
      autoZoomLastClient = { x: clientX, y: clientY };
    }
    if (strength <= 0) {
      stopDrawingAutoZoom();
      return;
    }
    autoZoomStrength = strength;
    autoZoomActive = true;
    if (autoZoomRaf == null) {
      autoZoomLastTs = 0;
      autoZoomRaf = requestAnimationFrame(tickDrawingAutoZoom);
    }
  }

  function gestureHost() {
    return document.getElementById('chart-wrap') || drawingCapture;
  }

  function releaseCapturedPointer(pointerId) {
    if (pointerId == null) {
      return;
    }
    var host = gestureHost();
    if (host && typeof host.releasePointerCapture === 'function') {
      try {
        host.releasePointerCapture(pointerId);
      } catch (eRelease) {}
    }
    if (drawingCapture && drawingCapture !== host && typeof drawingCapture.releasePointerCapture === 'function') {
      try {
        drawingCapture.releasePointerCapture(pointerId);
      } catch (eReleaseCap) {}
    }
  }

  function abortActiveDrawingGesture() {
    stopDrawingAutoZoom();
    var point = lastAbortPoint;
    if (activeFreehandPointer != null) {
      releaseCapturedPointer(activeFreehandPointer);
      post({
        type: 'freehandPoint',
        time: point.time,
        price: point.price,
        phase: 'end'
      });
      activeFreehandPointer = null;
    }
    if (activeDrawingPointer != null) {
      releaseCapturedPointer(activeDrawingPointer);
      postDrawingPointer(
        'cancel',
        point,
        drawingPointerTarget || { target: 'empty', drawingId: null, handleIndex: null },
        drawingPointerMoved
      );
      activeDrawingPointer = null;
      drawingPointerTarget = null;
      drawingPointerOrigin = null;
      drawingPointerMoved = false;
    }
  }

  function beginMultiTouchPassthrough() {
    if (multiTouchSuppress) {
      return;
    }
    multiTouchSuppress = true;
    abortActiveDrawingGesture();
    syncCapturePointerEvents();
    // Cancelled edit — restore zoom/pan right away.
    if (typeof window.__GAINZALGO_SYNC_CHART_INTERACTION__ === 'function') {
      window.__GAINZALGO_SYNC_CHART_INTERACTION__(
        selectedDrawingId ? 'selected' : drawingMode === 'placing' ? 'placing' : 'idle'
      );
    }
  }

  function clearMultiTouchPassthroughIfIdle() {
    if (!multiTouchSuppress) {
      return;
    }
    if (Object.keys(trackedTouchIds).length > 0) {
      return;
    }
    multiTouchSuppress = false;
    syncCapturePointerEvents();
  }

  function chartPointFromClientOnWrap(clientX, clientY) {
    if (!chart || !candleSeries) return { time: null, price: null, x: 0, y: 0 };
    var wrap = document.getElementById('chart-wrap');
    var rect = wrap
      ? wrap.getBoundingClientRect()
      : drawingCapture
        ? drawingCapture.getBoundingClientRect()
        : { left: 0, top: 0 };
    var leftW = 0;
    try {
      leftW = chart.priceScale('left').width() || 0;
    } catch (eLeft) {}
    var localX = clientX - rect.left - leftW;
    var localY = clientY - rect.top;
    // Prefer logical extrapolation so empty future pane yields valid times.
    var time =
      typeof resolveTimeFromCoordinateX === 'function'
        ? resolveTimeFromCoordinateX(localX)
        : chart.timeScale().coordinateToTime(localX);
    var price = candleSeries.coordinateToPrice(localY);
    return {
      time: finiteNumber(time) ? time : null,
      price: finiteNumber(price) ? price : null,
      x: localX,
      y: localY
    };
  }

  function claimWrapPointer(event, point, targetInfo) {
    event.preventDefault();
    if (typeof event.stopPropagation === 'function') {
      event.stopPropagation();
    }
    activeDrawingPointer = event.pointerId;
    drawingPointerMoved = false;
    drawingPointerOrigin = { x: point.x, y: point.y };
    drawingPointerTarget = targetInfo;
    lastAbortPoint = { time: point.time, price: point.price };
    var host = gestureHost();
    if (host && typeof host.setPointerCapture === 'function') {
      try {
        host.setPointerCapture(event.pointerId);
      } catch (eCap) {}
    }
    // Lock pan/pinch immediately — do not wait for the RN editing mode round-trip.
    if (typeof window.__GAINZALGO_SYNC_CHART_INTERACTION__ === 'function') {
      window.__GAINZALGO_SYNC_CHART_INTERACTION__('editing');
    }
    postDrawingPointer('start', point, drawingPointerTarget, false);
  }

  function onWrapPointerDown(event) {
    if (multiTouchSuppress) {
      return;
    }
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      trackedTouchIds[event.pointerId] = true;
      if (Object.keys(trackedTouchIds).length > 1) {
        if (
          drawingOverlayShouldCapturePointers(drawingMode) ||
          drawingOverlayShouldRouteSelectedHits(drawingMode) ||
          drawingOverlayIsEditing(drawingMode) ||
          activeDrawingPointer != null ||
          activeFreehandPointer != null
        ) {
          beginMultiTouchPassthrough();
        }
        return;
      }
    }
    if (event.isPrimary === false) {
      if (
        activeDrawingPointer != null ||
        drawingOverlayShouldRouteSelectedHits(drawingMode) ||
        drawingOverlayIsEditing(drawingMode)
      ) {
        beginMultiTouchPassthrough();
      }
      return;
    }
    // Active edit: ignore extra primary downs; moves/up handle the gesture.
    if (activeDrawingPointer != null) {
      return;
    }
    if (!drawingOverlayShouldRouteSelectedHits(drawingMode)) {
      return;
    }
    var point = chartPointFromClientOnWrap(event.clientX, event.clientY);
    var targetInfo = resolvePointerTarget(point.x, point.y);
    if (targetInfo.target === 'empty') {
      return;
    }
    // Only the selected drawing's handle/body; empty pane stays with LWC.
    if (
      targetInfo.drawingId &&
      selectedDrawingId &&
      targetInfo.drawingId !== selectedDrawingId
    ) {
      return;
    }
    claimWrapPointer(event, point, targetInfo);
  }

  function onWrapPointerMove(event) {
    if (multiTouchSuppress) {
      return;
    }
    if (activeDrawingPointer !== event.pointerId || !drawingPointerTarget) {
      return;
    }
    event.preventDefault();
    if (typeof event.stopPropagation === 'function') {
      event.stopPropagation();
    }
    var point = chartPointFromClientOnWrap(event.clientX, event.clientY);
    lastAbortPoint = { time: point.time, price: point.price };
    if (drawingPointerOrigin) {
      var dx = point.x - drawingPointerOrigin.x;
      var dy = point.y - drawingPointerOrigin.y;
      if (Math.sqrt(dx * dx + dy * dy) > TAP_SLOP_PX) {
        drawingPointerMoved = true;
      }
    }
    noteDrawingAutoZoomPointer(point.x, event.clientX, event.clientY);
    postDrawingPointer('move', point, drawingPointerTarget, drawingPointerMoved);
  }

  function onWrapPointerUp(event, cancelled) {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      delete trackedTouchIds[event.pointerId];
    }
    if (activeDrawingPointer === event.pointerId && drawingPointerTarget) {
      event.preventDefault();
      if (typeof event.stopPropagation === 'function') {
        event.stopPropagation();
      }
      stopDrawingAutoZoom();
      var point = chartPointFromClientOnWrap(event.clientX, event.clientY);
      lastAbortPoint = { time: point.time, price: point.price };
      postDrawingPointer(
        cancelled ? 'cancel' : 'end',
        point,
        drawingPointerTarget,
        drawingPointerMoved
      );
      releaseCapturedPointer(activeDrawingPointer);
      activeDrawingPointer = null;
      drawingPointerTarget = null;
      drawingPointerOrigin = null;
      drawingPointerMoved = false;
      // Restore gestures immediately; RN will confirm via setDrawingMode(selected/idle).
      if (typeof window.__GAINZALGO_SYNC_CHART_INTERACTION__ === 'function') {
        window.__GAINZALGO_SYNC_CHART_INTERACTION__(
          selectedDrawingId ? 'selected' : 'idle'
        );
      }
    }
    clearMultiTouchPassthroughIfIdle();
  }

  function installMultiTouchGuards() {
    var wrap = document.getElementById('chart-wrap');
    if (!wrap || wrap.__gainzalgoGestureRouter) {
      return;
    }
    wrap.__gainzalgoGestureRouter = true;
    wrap.addEventListener('pointerdown', onWrapPointerDown, true);
    wrap.addEventListener('pointermove', onWrapPointerMove, true);
    wrap.addEventListener(
      'pointerup',
      function (event) {
        onWrapPointerUp(event, false);
      },
      true
    );
    wrap.addEventListener(
      'pointercancel',
      function (event) {
        onWrapPointerUp(event, true);
      },
      true
    );
  }

  function formatFibLevelLabel(ratio, price) {
    var ratioText =
      ratio === 0 || ratio === 1 || ratio === 0.5
        ? String(ratio)
        : String(Math.round(ratio * 1000) / 1000);
    var abs = Math.abs(price);
    var digits = abs >= 1000 ? 2 : abs >= 1 ? 2 : 4;
    return ratioText + ' · ' + price.toFixed(digits);
  }

  function formatRiskRewardLabel(entry, target, stop) {
    var risk = Math.abs(entry - stop);
    var reward = Math.abs(target - entry);
    if (!(risk > 0) || !isFinite(reward)) return null;
    return 'Risk:Reward 1:' + (reward / risk).toFixed(2);
  }

  function clearCursorMarker() {
    lastCursorMarker = null;
    if (cursorMarkerLayer) {
      while (cursorMarkerLayer.firstChild) {
        cursorMarkerLayer.removeChild(cursorMarkerLayer.firstChild);
      }
    }
  }

  function renderCursorMarker(point) {
    ensureDrawingOverlayRoot();
    clearCursorMarker();
    if (!point || !finiteNumber(point.x) || !finiteNumber(point.y)) return;
    lastCursorMarker = point;
    if (cursorMode === 'dot') {
      cursorMarkerLayer.appendChild(svgNode('circle', {
        cx: point.x, cy: point.y, r: 5,
        fill: '#F8FAFC', stroke: '#0EA5E9', 'stroke-width': 2
      }));
      return;
    }
    if (cursorMode === 'arrow') {
      var size = 10;
      cursorMarkerLayer.appendChild(svgNode('polygon', {
        points: [
          point.x + ',' + (point.y - size),
          (point.x - size * 0.7) + ',' + (point.y + size * 0.55),
          point.x + ',' + (point.y + size * 0.15),
          (point.x + size * 0.7) + ',' + (point.y + size * 0.55)
        ].join(' '),
        fill: '#F8FAFC',
        stroke: '#94A3B8',
        'stroke-width': 1
      }));
    }
  }

  function applyCursorMode(mode) {
    cursorMode = mode === 'dot' || mode === 'arrow' ? mode : 'cursor';
    if (!chart) return;
    if (cursorMode === 'dot') {
      chart.applyOptions({
        crosshair: {
          mode: LightweightCharts.CrosshairMode.Magnet,
          vertLine: { visible: false },
          horzLine: { visible: false }
        }
      });
    } else if (cursorMode === 'arrow') {
      chart.applyOptions({
        crosshair: {
          mode: LightweightCharts.CrosshairMode.Hidden,
          vertLine: { visible: false },
          horzLine: { visible: false }
        }
      });
    } else {
      chart.applyOptions({
        crosshair: {
          mode: LightweightCharts.CrosshairMode.Normal,
          vertLine: { visible: true },
          horzLine: { visible: true }
        }
      });
      clearCursorMarker();
    }
  }

  function attachDrawingSyncPrimitive() {
    if (!candleSeries || drawingSyncPrimitive || typeof candleSeries.attachPrimitive !== 'function') {
      return;
    }
    drawingSyncPrimitive = {
      updateAllViews: function () {
        layoutOverlayToPane();
        invalidateDrawings();
      },
      paneViews: function () { return []; }
    };
    try {
      candleSeries.attachPrimitive(drawingSyncPrimitive);
    } catch (e) {
      drawingSyncPrimitive = null;
    }
  }

  function drawingTimes(d) {
    var times = [];
    function push(v) {
      if (finiteNumber(v)) times.push(v);
    }
    push(d.time); push(d.startTime); push(d.endTime);
    push(d.aTime); push(d.bTime); push(d.cTime); push(d.entryTime);
    if (Array.isArray(d.points)) {
      d.points.forEach(function (p) { push(p && p.time); });
    }
    return times;
  }

  function drawingHasUnresolvedTime(d) {
    var times = drawingTimes(d);
    for (var i = 0; i < times.length; i += 1) {
      if (xFor(times[i]) == null) return true;
    }
    return false;
  }

  function drawingSize() {
    ensureDrawingOverlayRoot();
    var metrics = readPlotPaneMetrics();
    if (metrics.paneWidth != null && metrics.paneHeight != null) {
      return {
        width: Math.max(0, metrics.paneWidth),
        height: Math.max(0, metrics.paneHeight)
      };
    }
    var root = drawingOverlayRoot;
    return {
      width: Math.max(0, root ? root.clientWidth : 0),
      height: Math.max(0, root ? root.clientHeight : 0)
    };
  }

  function xFor(time) {
    if (!chart || !finiteNumber(time)) return null;
    // Future absolute times are not in the series — map via logical extrapolation.
    if (typeof resolveCoordinateFromUnixTime === 'function') {
      var extrapolated = resolveCoordinateFromUnixTime(time);
      return finiteNumber(extrapolated) ? extrapolated : null;
    }
    var value = chart.timeScale().timeToCoordinate(time);
    return finiteNumber(value) ? value : null;
  }

  function yFor(price) {
    if (!candleSeries || !finiteNumber(price)) return null;
    var value = candleSeries.priceToCoordinate(price);
    return finiteNumber(value) ? value : null;
  }

  function screenPoint(point) {
    if (!point) return null;
    var x = xFor(point.time);
    var y = yFor(point.price);
    return x == null || y == null ? null : { x: x, y: y };
  }

  function appearance(d) {
    var style = finiteNumber(d.lineStyle) ? d.lineStyle : 0;
    var color = typeof d.color === 'string' ? d.color : '#FFFFFF';
    // Native currently may serialize #RRGGBBAA as well as a separate opacity.
    // Strip the embedded alpha so opacity is not applied twice.
    if (/^#[0-9a-fA-F]{8}$/.test(color)) color = color.slice(0, 7);
    return {
      stroke: color,
      width: finiteNumber(d.lineWidth) ? Math.max(1, d.lineWidth) : 2,
      opacity: finiteNumber(d.opacity) ? Math.max(0, Math.min(1, d.opacity)) : 1,
      dash: style === 1 ? '2 4' : style === 2 ? '8 6' : null
    };
  }

  function styledAttrs(d, extra) {
    var look = appearance(d);
    var attrs = {
      fill: 'none',
      stroke: look.stroke,
      'stroke-width': look.width,
      'stroke-opacity': look.opacity,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'vector-effect': 'non-scaling-stroke'
    };
    if (look.dash) attrs['stroke-dasharray'] = look.dash;
    if (extra) {
      Object.keys(extra).forEach(function (key) {
        attrs[key] = extra[key];
      });
    }
    return attrs;
  }

  function appendShape(name, attrs) {
    var node = svgNode(name, attrs);
    drawingSvg.appendChild(node);
    return node;
  }

  function appendLine(d, x1, y1, x2, y2, extra) {
    appendShape('line', styledAttrs(d, Object.assign({
      x1: x1, y1: y1, x2: x2, y2: y2
    }, extra || {})));
  }

  function appendPath(d, path, extra) {
    appendShape('path', styledAttrs(d, Object.assign({ d: path }, extra || {})));
  }

  function appendPolyline(d, points, close, extra) {
    if (!points || points.length < 2) return;
    var value = points.map(function (p) { return p.x + ',' + p.y; }).join(' ');
    if (close) value += ' ' + points[0].x + ',' + points[0].y;
    appendShape('polyline', styledAttrs(d, Object.assign({ points: value }, extra || {})));
  }

  function appendLabel(text, x, y, d, options) {
    if (text == null || !finiteNumber(x) || !finiteNumber(y)) return;
    var look = appearance(d);
    var group = svgNode('g');
    var label = svgNode('text', {
      x: x,
      y: y,
      fill: options && options.color ? options.color : look.stroke,
      'fill-opacity': look.opacity,
      'font-size': options && options.size ? options.size : 11,
      'font-family': 'Inter, system-ui, sans-serif',
      'font-weight': options && options.bold ? '700' : '600',
      'dominant-baseline': 'middle',
      'text-anchor': options && options.anchor ? options.anchor : 'start'
    });
    label.textContent = String(text);
    group.appendChild(label);
    drawingSvg.appendChild(group);
    if (options && options.background) {
      try {
        var box = label.getBBox();
        var bg = svgNode('rect', {
          x: box.x - 4,
          y: box.y - 3,
          width: box.width + 8,
          height: box.height + 6,
          rx: options.radius || 3,
          fill: options.background,
          'fill-opacity': options.backgroundOpacity == null ? 0.82 : options.backgroundOpacity
        });
        group.insertBefore(bg, label);
      } catch (e) {}
    }
  }

  function arrowHead(d, from, to, sizeBounds) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var length = Math.sqrt(dx * dx + dy * dy);
    if (length < 0.01) return;
    if (
      sizeBounds &&
      (to.x < 0 || to.y < 0 || to.x > sizeBounds.width || to.y > sizeBounds.height)
    ) {
      return;
    }
    var ux = dx / length;
    var uy = dy / length;
    var size = Math.max(8, appearance(d).width * 4);
    var baseX = to.x - ux * size;
    var baseY = to.y - uy * size;
    var wing = size * 0.52;
    var points = [
      to,
      { x: baseX - uy * wing, y: baseY + ux * wing },
      { x: baseX + uy * wing, y: baseY - ux * wing }
    ];
    if (sizeBounds) {
      for (var ai = 0; ai < points.length; ai += 1) {
        points[ai] = {
          x: Math.min(sizeBounds.width, Math.max(0, points[ai].x)),
          y: Math.min(sizeBounds.height, Math.max(0, points[ai].y))
        };
      }
    }
    var look = appearance(d);
    appendShape('polygon', {
      points: points.map(function (p) { return p.x + ',' + p.y; }).join(' '),
      fill: look.stroke,
      'fill-opacity': look.opacity
    });
  }

  function clippedLine(p1, p2, width, height, rayOnly) {
    var dx = p2.x - p1.x;
    var dy = p2.y - p1.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.001) return null;
    var tMin = rayOnly ? 0 : -Infinity;
    var tMax = Infinity;

    function clipAxis(origin, delta, min, max) {
      if (Math.abs(delta) < 0.00001) {
        return origin >= min && origin <= max;
      }
      var a = (min - origin) / delta;
      var b = (max - origin) / delta;
      if (a > b) {
        var swap = a; a = b; b = swap;
      }
      tMin = Math.max(tMin, a);
      tMax = Math.min(tMax, b);
      return tMin <= tMax;
    }

    if (!clipAxis(p1.x, dx, 0, width) || !clipAxis(p1.y, dy, 0, height)) {
      return null;
    }
    return {
      start: { x: p1.x + dx * tMin, y: p1.y + dy * tMin },
      end: { x: p1.x + dx * tMax, y: p1.y + dy * tMax }
    };
  }

  /** Finite segment clip (trend/arrow) — does not extend beyond anchors. */
  function clippedSegment(p1, p2, width, height) {
    var dx = p2.x - p1.x;
    var dy = p2.y - p1.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.001) {
      if (p1.x >= 0 && p1.y >= 0 && p1.x <= width && p1.y <= height) {
        return { start: p1, end: p1 };
      }
      return null;
    }
    var tMin = 0;
    var tMax = 1;

    function clipAxis(origin, delta, min, max) {
      if (Math.abs(delta) < 0.00001) {
        return origin >= min && origin <= max;
      }
      var a = (min - origin) / delta;
      var b = (max - origin) / delta;
      if (a > b) {
        var swap = a; a = b; b = swap;
      }
      tMin = Math.max(tMin, a);
      tMax = Math.min(tMax, b);
      return tMin <= tMax;
    }

    if (!clipAxis(p1.x, dx, 0, width) || !clipAxis(p1.y, dy, 0, height)) {
      return null;
    }
    return {
      start: { x: p1.x + dx * tMin, y: p1.y + dy * tMin },
      end: { x: p1.x + dx * tMax, y: p1.y + dy * tMax }
    };
  }

  function newHit(d) {
    var hit = { id: d.id, segments: [], points: [], boxes: [], ellipses: [] };
    drawingHitGeometry.push(hit);
    return hit;
  }

  function hitSegment(hit, a, b) {
    if (a && b) hit.segments.push([a.x, a.y, b.x, b.y]);
  }

  function hitPolyline(hit, points, close) {
    for (var i = 1; i < points.length; i += 1) {
      hitSegment(hit, points[i - 1], points[i]);
    }
    if (close && points.length > 2) hitSegment(hit, points[points.length - 1], points[0]);
  }

  function renderTwoPointLine(d, size, hit) {
    var a = screenPoint({ time: d.startTime, price: d.startPrice });
    var b = screenPoint({ time: d.endTime, price: d.endPrice });
    if (!a || !b) return;
    var start = a;
    var end = b;
    if (d.type === 'horizontalRay') {
      if (a.y < 0 || a.y > size.height) return;
      start = { x: Math.min(size.width, Math.max(0, a.x)), y: a.y };
      end = { x: size.width, y: a.y };
    } else if (d.type === 'ray' || d.type === 'extendedLine') {
      var infinite = clippedLine(
        a,
        b,
        size.width,
        size.height,
        d.type === 'ray'
      );
      if (!infinite) return;
      start = infinite.start;
      end = infinite.end;
    } else {
      // Finite trend/arrow segments: clip to pane without extending past anchors.
      var segment = clippedSegment(a, b, size.width, size.height);
      if (!segment) return;
      start = segment.start;
      end = segment.end;
    }
    appendLine(d, start.x, start.y, end.x, end.y);
    hitSegment(hit, start, end);
    if (d.type === 'arrowLine' || d.type === 'doubleArrow') {
      arrowHead(d, start, end, size);
    }
    if (d.type === 'doubleArrow') {
      arrowHead(d, end, start, size);
    }
  }

  function renderFibRetracement(d, size, hit) {
    var a = screenPoint({ time: d.startTime, price: d.startPrice });
    var b = screenPoint({ time: d.endTime, price: d.endPrice });
    if (!a || !b) return;
    var ratios = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
    var left = Math.min(a.x, b.x);
    var right = Math.max(a.x, b.x);
    if (Math.abs(right - left) < 2) right = size.width;
    // Keep in sync with fibRetracementLevels: B - ratio*(B-A)
    var delta = d.endPrice - d.startPrice;
    ratios.forEach(function (ratio) {
      var price = d.endPrice - delta * ratio;
      var y = yFor(price);
      if (y == null) return;
      appendLine(d, left, y, right, y, { 'stroke-opacity': Math.max(0.35, appearance(d).opacity) });
      appendLabel(formatFibLevelLabel(ratio, price), right + 4, y, d, {
        size: 10, background: '#111318'
      });
      hitSegment(hit, { x: left, y: y }, { x: right, y: y });
    });
    appendLine(d, a.x, a.y, b.x, b.y, { 'stroke-opacity': 0.45 });
  }

  function renderFibExtension(d, size, hit) {
    var a = screenPoint({ time: d.aTime, price: d.aPrice });
    var b = screenPoint({ time: d.bTime, price: d.bPrice });
    var c = screenPoint({ time: d.cTime, price: d.cPrice });
    if (!a || !b || !c) return;
    appendPolyline(d, [a, b, c], false, { 'stroke-opacity': 0.6 });
    hitPolyline(hit, [a, b, c], false);
    [0.618, 1, 1.272, 1.618, 2, 2.618].forEach(function (ratio) {
      var price = d.cPrice + (d.bPrice - d.aPrice) * ratio;
      var y = yFor(price);
      if (y == null) return;
      appendLine(d, c.x, y, size.width, y);
      appendLabel(
        formatFibLevelLabel(ratio, price),
        Math.min(size.width - 72, c.x + 4),
        y - 7,
        d,
        { size: 10, background: '#111318' }
      );
      hitSegment(hit, { x: c.x, y: y }, { x: size.width, y: y });
    });
  }

  function mappedPoints(raw) {
    if (!Array.isArray(raw)) return [];
    var result = [];
    raw.forEach(function (point) {
      var mapped = screenPoint(point);
      if (mapped) result.push(mapped);
    });
    return result;
  }

  function renderPattern(d, hit) {
    var points = mappedPoints(d.points);
    var required = d.type === 'abcdPattern' ? 4 : 3;
    if (points.length !== required) return;
    var closed = d.type !== 'abcdPattern';
    var look = appearance(d);
    if (d.type === 'triangle') {
      appendShape('polygon', styledAttrs(d, {
        points: points.map(function (p) { return p.x + ',' + p.y; }).join(' '),
        fill: look.stroke,
        'fill-opacity': 0.12 * look.opacity
      }));
    } else {
      appendPolyline(d, points, closed);
    }
    hitPolyline(hit, points, closed);
    if (d.type === 'abcdPattern' || d.type === 'trianglePattern') {
      var labels = d.type === 'abcdPattern' ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
      points.forEach(function (point, index) {
        appendLabel(labels[index], point.x + 5, point.y - 7, d, { size: 10, bold: true });
        hit.points.push([point.x, point.y]);
      });
    } else {
      points.forEach(function (point) {
        hit.points.push([point.x, point.y]);
      });
    }
  }

  function renderPosition(d, size, hit) {
    var x1 = xFor(d.entryTime);
    var x2 = xFor(d.endTime);
    var entryY = yFor(d.entryPrice);
    var targetY = yFor(d.targetPrice);
    var stopY = yFor(d.stopPrice);
    if (x1 == null || entryY == null || targetY == null || stopY == null) return;
    // Position builders use endTime + 1 as a width sentinel, which may not be
    // an exact time-scale point. Give it a stable on-screen width in that case.
    if (x2 == null) x2 = Math.min(size.width, x1 + Math.max(48, size.width * 0.12));
    var left = Math.min(x1, x2);
    var width = Math.max(2, Math.abs(x2 - x1));
    appendShape('rect', {
      x: left, y: Math.min(entryY, targetY), width: width,
      height: Math.max(1, Math.abs(entryY - targetY)),
      fill: '#22C55E', 'fill-opacity': 0.2 * appearance(d).opacity,
      stroke: 'none'
    });
    appendShape('rect', {
      x: left, y: Math.min(entryY, stopY), width: width,
      height: Math.max(1, Math.abs(entryY - stopY)),
      fill: '#EF4444', 'fill-opacity': 0.2 * appearance(d).opacity,
      stroke: 'none'
    });
    appendLine(d, left, entryY, left + width, entryY);
    appendLine(d, left, targetY, left + width, targetY);
    appendLine(d, left, stopY, left + width, stopY);
    var rrLabel = formatRiskRewardLabel(d.entryPrice, d.targetPrice, d.stopPrice);
    if (rrLabel) {
      appendLabel(rrLabel, left + width / 2, entryY - 10, d, {
        anchor: 'middle', size: 10, background: '#111318'
      });
    }
    hit.boxes.push([left, Math.min(targetY, stopY), left + width, Math.max(targetY, stopY)]);
  }

  function renderRectLike(d, hit) {
    var a = screenPoint({ time: d.startTime, price: d.startPrice });
    var b = screenPoint({ time: d.endTime, price: d.endPrice });
    if (!a || !b) return;
    var look = appearance(d);
    if (d.type === 'circle') {
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var radius = Math.sqrt(dx * dx + dy * dy);
      appendShape('circle', styledAttrs(d, {
        cx: a.x, cy: a.y, r: radius,
        fill: look.stroke, 'fill-opacity': 0.06 * look.opacity
      }));
      hit.ellipses.push([a.x, a.y, radius, radius]);
      return;
    }
    var left = Math.min(a.x, b.x);
    var top = Math.min(a.y, b.y);
    var width = Math.abs(b.x - a.x);
    var height = Math.abs(b.y - a.y);
    if (d.type === 'ellipse') {
      appendShape('ellipse', styledAttrs(d, {
        cx: left + width / 2, cy: top + height / 2,
        rx: width / 2, ry: height / 2,
        fill: look.stroke, 'fill-opacity': 0.06 * look.opacity
      }));
      hit.ellipses.push([left + width / 2, top + height / 2, width / 2, height / 2]);
    } else {
      appendShape('rect', styledAttrs(d, {
        x: left, y: top, width: width, height: height,
        rx: d.type === 'roundedRectangle' ? Math.min(12, width / 4, height / 4) : 0,
        fill: look.stroke, 'fill-opacity': 0.06 * look.opacity
      }));
      hit.boxes.push([left, top, left + width, top + height]);
    }
  }

  function renderMarker(d, hit) {
    var p = screenPoint({ time: d.time, price: d.price });
    if (!p) return;
    var radius = 8 + appearance(d).width;
    if (d.type === 'checkmark') {
      appendPath(d, 'M ' + (p.x - radius) + ' ' + p.y + ' L ' + (p.x - 2) + ' ' + (p.y + radius * 0.65) + ' L ' + (p.x + radius) + ' ' + (p.y - radius));
    } else if (d.type === 'crossMarker') {
      appendLine(d, p.x - radius, p.y - radius, p.x + radius, p.y + radius);
      appendLine(d, p.x + radius, p.y - radius, p.x - radius, p.y + radius);
    } else if (d.type === 'upArrow') {
      appendLine(d, p.x, p.y + radius, p.x, p.y - radius);
      arrowHead(d, { x: p.x, y: p.y + radius }, { x: p.x, y: p.y - radius });
    } else {
      appendLine(d, p.x, p.y - radius, p.x, p.y + radius);
      arrowHead(d, { x: p.x, y: p.y - radius }, { x: p.x, y: p.y + radius });
    }
    hit.points.push([p.x, p.y]);
  }

  function renderAnnotation(d, hit) {
    var p = screenPoint({ time: d.time, price: d.price });
    if (!p) return;
    var text = typeof d.text === 'string' ? d.text : '';
    if (d.type === 'note') {
      appendLabel(text, p.x + 7, p.y, d, {
        size: 11, background: '#20242C', backgroundOpacity: 0.94, radius: 4
      });
      appendShape('circle', {
        cx: p.x, cy: p.y, r: 3, fill: appearance(d).stroke,
        'fill-opacity': appearance(d).opacity
      });
    } else {
      appendLabel(text, p.x, p.y, d, { size: 12, bold: true });
    }
    hit.points.push([p.x, p.y]);
  }

  function renderFreehand(d, hit) {
    var points = mappedPoints(d.points);
    if (points.length < 2) return;
    appendPolyline(d, points, false);
    hitPolyline(hit, points, false);
  }

  function elapsedLabel(start, end) {
    var seconds = Math.abs(end - start);
    if (seconds >= 86400) return (seconds / 86400).toFixed(seconds % 86400 === 0 ? 0 : 1) + 'd';
    if (seconds >= 3600) return (seconds / 3600).toFixed(seconds % 3600 === 0 ? 0 : 1) + 'h';
    if (seconds >= 60) return (seconds / 60).toFixed(seconds % 60 === 0 ? 0 : 1) + 'm';
    return seconds.toFixed(0) + 's';
  }

  function priceLabel(start, end) {
    var delta = end - start;
    var percent = start === 0 ? null : delta / Math.abs(start) * 100;
    return (delta >= 0 ? '+' : '') + delta.toFixed(4) +
      (percent == null ? '' : ' (' + (percent >= 0 ? '+' : '') + percent.toFixed(2) + '%)');
  }

  function renderMeasure(d, hit) {
    var a;
    var b;
    var label;
    if (d.type === 'priceRange') {
      var x = xFor(d.time);
      var y1 = yFor(d.startPrice);
      var y2 = yFor(d.endPrice);
      if (x == null || y1 == null || y2 == null) return;
      a = { x: x, y: y1 };
      b = { x: x, y: y2 };
      label = priceLabel(d.startPrice, d.endPrice);
    } else if (d.type === 'dateRange') {
      var dx1 = xFor(d.startTime);
      var dx2 = xFor(d.endTime);
      var dy = yFor(d.price);
      if (dx1 == null || dx2 == null || dy == null) return;
      a = { x: dx1, y: dy };
      b = { x: dx2, y: dy };
      label = elapsedLabel(d.startTime, d.endTime);
    } else {
      a = screenPoint({ time: d.startTime, price: d.startPrice });
      b = screenPoint({ time: d.endTime, price: d.endPrice });
      if (!a || !b) return;
      label = priceLabel(d.startPrice, d.endPrice) + ' · ' + elapsedLabel(d.startTime, d.endTime);
    }
    appendLine(d, a.x, a.y, b.x, b.y);
    appendLine(d, a.x - 5, a.y, a.x + 5, a.y);
    appendLine(d, b.x - 5, b.y, b.x + 5, b.y);
    appendLabel(label, (a.x + b.x) / 2, (a.y + b.y) / 2 - 10, d, {
      anchor: 'middle', size: 10, background: '#111318'
    });
    hitSegment(hit, a, b);
  }

  function renderOneDrawing(d, size) {
    if (!d || typeof d.id !== 'string' || typeof d.type !== 'string') return;
    var hit = newHit(d);
    if (d.type === 'horizontalLine') {
      var y = yFor(d.price);
      if (y != null && y >= 0 && y <= size.height) {
        appendLine(d, 0, y, size.width, y);
        hitSegment(hit, { x: 0, y: y }, { x: size.width, y: y });
      }
    } else if (d.type === 'verticalLine') {
      var x = xFor(d.time);
      if (x != null && x >= 0 && x <= size.width) {
        appendLine(d, x, 0, x, size.height);
        hitSegment(hit, { x: x, y: 0 }, { x: x, y: size.height });
      }
    } else if (
      d.type === 'trendLine' || d.type === 'arrowLine' || d.type === 'doubleArrow' ||
      d.type === 'ray' || d.type === 'extendedLine' || d.type === 'horizontalRay'
    ) {
      renderTwoPointLine(d, size, hit);
    } else if (d.type === 'fibRetracement') {
      renderFibRetracement(d, size, hit);
    } else if (d.type === 'fibExtension') {
      renderFibExtension(d, size, hit);
    } else if (d.type === 'abcdPattern' || d.type === 'trianglePattern' || d.type === 'triangle') {
      renderPattern(d, hit);
    } else if (d.type === 'longPosition' || d.type === 'shortPosition') {
      renderPosition(d, size, hit);
    } else if (
      d.type === 'circle' || d.type === 'roundedRectangle' ||
      d.type === 'rectangle' || d.type === 'ellipse'
    ) {
      renderRectLike(d, hit);
    } else if (
      d.type === 'checkmark' || d.type === 'crossMarker' ||
      d.type === 'upArrow' || d.type === 'downArrow'
    ) {
      renderMarker(d, hit);
    } else if (d.type === 'text' || d.type === 'note') {
      renderAnnotation(d, hit);
    } else if (d.type === 'freehand') {
      renderFreehand(d, hit);
    } else if (
      d.type === 'priceRange' || d.type === 'dateRange' || d.type === 'priceDateRange'
    ) {
      renderMeasure(d, hit);
    }
  }

  function clipHandlePoint(point, size, margin) {
    if (!point || !finiteNumber(point.x) || !finiteNumber(point.y)) return null;
    var pad = margin == null ? 6 : margin;
    if (size.width <= pad * 2 || size.height <= pad * 2) return null;
    var maxOut = Math.max(size.width, size.height) * 0.05 + pad * 2;
    if (
      point.x < -maxOut ||
      point.y < -maxOut ||
      point.x > size.width + maxOut ||
      point.y > size.height + maxOut
    ) {
      return null;
    }
    return {
      index: point.index,
      x: Math.min(size.width - pad, Math.max(pad, point.x)),
      y: Math.min(size.height - pad, Math.max(pad, point.y))
    };
  }

  function selectionHandlePoints(drawing, size) {
    if (!drawing) return [];
    var raw = [];
    if (drawing.type === 'trendLine') {
      var a = screenPoint({ time: drawing.startTime, price: drawing.startPrice });
      var b = screenPoint({ time: drawing.endTime, price: drawing.endPrice });
      if (a) raw.push({ index: 0, x: a.x, y: a.y });
      if (b) raw.push({ index: 1, x: b.x, y: b.y });
    } else if (drawing.type === 'horizontalLine') {
      var y = yFor(drawing.price);
      if (y == null) return [];
      raw.push(
        { index: 0, x: Math.max(12, size.width * 0.18), y: y },
        { index: 0, x: Math.min(size.width - 12, size.width * 0.82), y: y }
      );
    } else if (drawing.type === 'verticalLine') {
      var x = xFor(drawing.time);
      if (x == null) return [];
      raw.push(
        { index: 0, x: x, y: Math.max(12, size.height * 0.22) },
        { index: 0, x: x, y: Math.min(size.height - 12, size.height * 0.78) }
      );
    }
    var clipped = [];
    for (var hi = 0; hi < raw.length; hi += 1) {
      var handle = clipHandlePoint(raw[hi], size, 6);
      if (handle) clipped.push(handle);
    }
    return clipped;
  }

  function renderSelectionChrome(size) {
    if (!selectedDrawingId) return;
    var selected = null;
    for (var i = 0; i < lastDrawings.length; i += 1) {
      if (lastDrawings[i] && lastDrawings[i].id === selectedDrawingId) {
        selected = lastDrawings[i];
        break;
      }
    }
    if (!selected) return;
    var handles = selectionHandlePoints(selected, size);
    handles.forEach(function (handle) {
      appendShape('circle', {
        cx: handle.x,
        cy: handle.y,
        r: 6,
        fill: '#FFFFFF',
        stroke: '#111318',
        'stroke-width': 1.5
      });
    });
  }

  function renderPreviewDrawing(size) {
    if (!previewDrawing) return;
    var before = drawingSvg.childNodes.length;
    var preview = Object.assign({}, previewDrawing, {
      id: previewDrawing.id || '__preview__',
      color: previewDrawing.color || '#FFFFFFAA',
      lineStyle: previewDrawing.lineStyle == null ? 2 : previewDrawing.lineStyle,
      opacity: previewDrawing.opacity == null ? 0.85 : previewDrawing.opacity
    });
    renderOneDrawing(preview, size);
    // Preview must not participate in committed hit testing.
    if (drawingHitGeometry.length && drawingSvg.childNodes.length > before) {
      drawingHitGeometry.pop();
    }
  }

  function renderDrawings() {
    ensureDrawingOverlayRoot();
    layoutOverlayToPane();
    drawingHitGeometry = [];
    if (!chart || !candleSeries) {
      while (drawingSvg.firstChild) drawingSvg.removeChild(drawingSvg.firstChild);
      lastRenderMeta = { unresolved: 0, rendered: 0, total: lastDrawings.length };
      return;
    }
    while (drawingSvg.firstChild) drawingSvg.removeChild(drawingSvg.firstChild);
    var size = drawingSize();
    drawingSvg.setAttribute('viewBox', '0 0 ' + size.width + ' ' + size.height);
    if (cursorMarkerLayer) {
      cursorMarkerLayer.setAttribute('viewBox', '0 0 ' + size.width + ' ' + size.height);
    }
    var unresolved = 0;
    var rendered = 0;
    for (var i = 0; i < lastDrawings.length; i += 1) {
      var before = drawingSvg.childNodes.length;
      var drawing = lastDrawings[i];
      if (drawingHasUnresolvedTime(drawing)) {
        unresolved += 1;
      }
      renderOneDrawing(drawing, size);
      if (drawingSvg.childNodes.length > before) {
        rendered += 1;
      }
    }
    renderPreviewDrawing(size);
    renderSelectionChrome(size);
    var nextMeta = {
      unresolved: unresolved,
      rendered: rendered,
      total: lastDrawings.length
    };
    var metaChanged =
      nextMeta.unresolved !== lastRenderMeta.unresolved ||
      nextMeta.rendered !== lastRenderMeta.rendered ||
      nextMeta.total !== lastRenderMeta.total;
    lastRenderMeta = nextMeta;
    if (metaChanged) {
      post({
        type: 'drawingsRenderStatus',
        unresolved: unresolved,
        rendered: rendered,
        total: lastDrawings.length
      });
    }
  }

  function clearDrawings() {
    lastDrawings = [];
    lastDrawingsFingerprint = '';
    drawingHitGeometry = [];
    if (drawingSvg) {
      while (drawingSvg.firstChild) drawingSvg.removeChild(drawingSvg.firstChild);
    }
    lastRenderMeta = { unresolved: 0, rendered: 0, total: 0 };
  }

  function syncDrawings(drawings) {
    lastDrawings = Array.isArray(drawings) ? drawings.slice() : [];
    lastDrawingsFingerprint = String(lastDrawings.length) + ':' +
      lastDrawings.map(function (d) { return d && d.id; }).join(',');
    flushDrawingsRender();
  }

  function segmentDistance(x, y, segment) {
    var x1 = segment[0], y1 = segment[1], x2 = segment[2], y2 = segment[3];
    var dx = x2 - x1, dy = y2 - y1;
    var length2 = dx * dx + dy * dy;
    if (length2 === 0) return Math.sqrt((x - x1) * (x - x1) + (y - y1) * (y - y1));
    var t = ((x - x1) * dx + (y - y1) * dy) / length2;
    t = Math.max(0, Math.min(1, t));
    var px = x1 + t * dx, py = y1 + t * dy;
    return Math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
  }

  function geometryDistance(x, y, item) {
    var best = Infinity;
    item.segments.forEach(function (segment) {
      best = Math.min(best, segmentDistance(x, y, segment));
    });
    item.points.forEach(function (point) {
      var dx = x - point[0], dy = y - point[1];
      best = Math.min(best, Math.sqrt(dx * dx + dy * dy));
    });
    item.boxes.forEach(function (box) {
      var inside = x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
      if (inside) best = 0;
      else {
        var nearX = Math.max(box[0], Math.min(box[2], x));
        var nearY = Math.max(box[1], Math.min(box[3], y));
        best = Math.min(best, Math.sqrt((x - nearX) * (x - nearX) + (y - nearY) * (y - nearY)));
      }
    });
    item.ellipses.forEach(function (ellipse) {
      var rx = Math.max(1, ellipse[2]), ry = Math.max(1, ellipse[3]);
      var normalized = Math.sqrt(
        Math.pow((x - ellipse[0]) / rx, 2) + Math.pow((y - ellipse[1]) / ry, 2)
      );
      best = Math.min(best, Math.abs(normalized - 1) * Math.min(rx, ry));
      if (normalized < 1) best = 0;
    });
    return best;
  }

  function nearestDrawingId(x, y) {
    var bestId = null;
    var bestDistance = 24;
    // Walk topmost-first so equal-distance ties keep the later drawing.
    for (var i = drawingHitGeometry.length - 1; i >= 0; i -= 1) {
      var distance = geometryDistance(x, y, drawingHitGeometry[i]);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestId = drawingHitGeometry[i].id;
      }
    }
    return bestId;
  }

  function hitTestDrawing(time, price) {
    var x = xFor(time);
    var y = yFor(price);
    var id = x == null || y == null ? null : nearestDrawingId(x, y);
    post({
      type: 'drawingHit',
      id: id,
      time: finiteNumber(time) ? time : null,
      price: finiteNumber(price) ? price : null
    });
  }

  function localPoint(clientX, clientY) {
    if (!drawingCapture) return null;
    var rect = drawingCapture.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function chartPointFromClient(clientX, clientY) {
    if (!chart || !candleSeries) return { time: null, price: null, x: 0, y: 0 };
    var local = localPoint(clientX, clientY) || { x: 0, y: 0 };
    var time =
      typeof resolveTimeFromCoordinateX === 'function'
        ? resolveTimeFromCoordinateX(local.x)
        : chart.timeScale().coordinateToTime(local.x);
    var price = candleSeries.coordinateToPrice(local.y);
    return {
      time: finiteNumber(time) ? time : null,
      price: finiteNumber(price) ? price : null,
      x: local.x,
      y: local.y
    };
  }

  function hitHandleAt(x, y) {
    if (!selectedDrawingId) return null;
    var selected = null;
    for (var i = 0; i < lastDrawings.length; i += 1) {
      if (lastDrawings[i] && lastDrawings[i].id === selectedDrawingId) {
        selected = lastDrawings[i];
        break;
      }
    }
    if (!selected) return null;
    var handles = selectionHandlePoints(selected, drawingSize());
    for (var h = 0; h < handles.length; h += 1) {
      var dx = x - handles[h].x;
      var dy = y - handles[h].y;
      if (Math.sqrt(dx * dx + dy * dy) <= HANDLE_HIT_RADIUS) {
        return { drawingId: selectedDrawingId, handleIndex: handles[h].index };
      }
    }
    return null;
  }

  function resolvePointerTarget(x, y) {
    var handle = hitHandleAt(x, y);
    if (handle) {
      return {
        target: 'handle',
        drawingId: handle.drawingId,
        handleIndex: handle.handleIndex
      };
    }
    var bodyId = nearestDrawingId(x, y);
    // While a drawing is selected, only its body is draggable — never steal
    // empty-pane pan/zoom for a different overlapping drawing.
    if (bodyId && (!selectedDrawingId || bodyId === selectedDrawingId)) {
      return { target: 'body', drawingId: bodyId, handleIndex: null };
    }
    return { target: 'empty', drawingId: null, handleIndex: null };
  }

  function postDrawingPointer(phase, point, targetInfo, moved) {
    post({
      type: 'drawingPointer',
      phase: phase,
      time: point.time,
      price: point.price,
      target: targetInfo.target,
      drawingId: targetInfo.drawingId,
      handleIndex: targetInfo.handleIndex,
      moved: !!moved
    });
  }

  function capturePoint(clientX, clientY, phase) {
    if (!drawingCapture || !chart || !candleSeries) return;
    var point = chartPointFromClient(clientX, clientY);
    post({
      type: 'freehandPoint',
      time: point.time,
      price: point.price,
      phase: phase
    });
  }

  function pointerDown(event) {
    // Pane capture is freehand-only; selection/editing use the wrap router.
    if (multiTouchSuppress || !drawingOverlayShouldCapturePointers(drawingMode)) {
      return;
    }
    if (event.isPrimary === false) {
      beginMultiTouchPassthrough();
      return;
    }
    if (drawingMode !== 'freehand') {
      return;
    }
    event.preventDefault();
    activeFreehandPointer = event.pointerId;
    lastAbortPoint = chartPointFromClient(event.clientX, event.clientY);
    if (drawingCapture.setPointerCapture) {
      try { drawingCapture.setPointerCapture(event.pointerId); } catch (e) {}
    }
    capturePoint(event.clientX, event.clientY, 'start');
  }

  function pointerMove(event) {
    if (multiTouchSuppress) {
      return;
    }
    if (drawingMode !== 'freehand') {
      return;
    }
    if (activeFreehandPointer !== event.pointerId) return;
    event.preventDefault();
    var freehandPoint = chartPointFromClient(event.clientX, event.clientY);
    lastAbortPoint = { time: freehandPoint.time, price: freehandPoint.price };
    capturePoint(event.clientX, event.clientY, 'move');
  }

  function pointerEnd(event, cancelled) {
    if (drawingMode !== 'freehand') {
      return;
    }
    if (activeFreehandPointer !== event.pointerId) return;
    event.preventDefault();
    capturePoint(event.clientX, event.clientY, cancelled ? 'end' : 'end');
    releaseCapturedPointer(activeFreehandPointer);
    activeFreehandPointer = null;
  }

  function installFreehandListeners() {
    if (!drawingCapture || drawingCapture.__gainzalgoPointersInstalled) return;
    drawingCapture.__gainzalgoPointersInstalled = true;
    if (window.PointerEvent) {
      drawingCapture.addEventListener('pointerdown', pointerDown, { passive: false });
      drawingCapture.addEventListener('pointermove', pointerMove, { passive: false });
      drawingCapture.addEventListener('pointerup', function (event) {
        pointerEnd(event, false);
      }, { passive: false });
      drawingCapture.addEventListener('pointercancel', function (event) {
        pointerEnd(event, true);
      }, { passive: false });
      return;
    }
    drawingCapture.addEventListener('mousedown', function (event) {
      pointerDown(event);
    });
    drawingCapture.addEventListener('mousemove', function (event) {
      pointerMove(event);
    });
    drawingCapture.addEventListener('mouseup', function (event) {
      pointerEnd(event, false);
    });
  }

  function setDrawingMode(mode) {
    drawingMode =
      mode === 'freehand' ||
      mode === 'erasing' ||
      mode === 'placing' ||
      mode === 'selected' ||
      mode === 'editing'
        ? mode
        : 'idle';
    ensureDrawingOverlayRoot();
    // Never abort an in-flight wrap-routed edit when RN switches selected→editing.
    // Only clear stale gestures when returning to non-interactive modes.
    if (
      (drawingMode === 'idle' || drawingMode === 'placing' || drawingMode === 'erasing') &&
      (activeFreehandPointer != null || activeDrawingPointer != null)
    ) {
      abortActiveDrawingGesture();
      multiTouchSuppress = false;
    }
    if (drawingMode === 'idle' || drawingMode === 'placing') {
      multiTouchSuppress = false;
    }
    // Auto-zoom only while placing or actively editing — stop on complete/cancel.
    if (
      drawingMode !== 'placing' &&
      drawingMode !== 'editing' &&
      activeDrawingPointer == null
    ) {
      stopDrawingAutoZoom();
    }
    syncCapturePointerEvents();
    if (typeof window.__GAINZALGO_SYNC_CHART_INTERACTION__ === 'function') {
      window.__GAINZALGO_SYNC_CHART_INTERACTION__(drawingMode);
    }
  }

  function clientFromPlotPoint(plotX, plotY) {
    var wrap = document.getElementById('chart-wrap');
    var rect = wrap
      ? wrap.getBoundingClientRect()
      : { left: 0, top: 0 };
    var metrics = readPlotPaneMetrics();
    return {
      x: rect.left + metrics.leftW + plotX,
      y: rect.top + plotY
    };
  }

  function noteAutoZoomFromCrosshair(param) {
    if (drawingMode !== 'placing' || activeDrawingPointer != null) {
      return;
    }
    if (!param || !param.point || !finiteNumber(param.point.x)) {
      stopDrawingAutoZoom();
      return;
    }
    var client = clientFromPlotPoint(param.point.x, param.point.y || 0);
    noteDrawingAutoZoomPointer(param.point.x, client.x, client.y);
  }

  function setDrawingSelection(nextSelectedId, nextPreview) {
    selectedDrawingId =
      typeof nextSelectedId === 'string' && nextSelectedId.length > 0
        ? nextSelectedId
        : null;
    previewDrawing = nextPreview && typeof nextPreview === 'object' ? nextPreview : null;
    invalidateDrawings();
  }

  function setCursorMode(mode) {
    applyCursorMode(mode);
  }

  function updateCursorFromCrosshair(param) {
    noteAutoZoomFromCrosshair(param);
    if (cursorMode !== 'dot' && cursorMode !== 'arrow') {
      clearCursorMarker();
      return;
    }
    if (!param || !param.point || !finiteNumber(param.point.x) || !finiteNumber(param.point.y)) {
      clearCursorMarker();
      return;
    }
    renderCursorMarker({ x: param.point.x, y: param.point.y });
  }

  window.__GAINZALGO_DRAW__ = {
    syncDrawings: syncDrawings,
    renderDrawings: renderDrawings,
    invalidateDrawings: invalidateDrawings,
    flushDrawingsRender: flushDrawingsRender,
    hitTestDrawing: hitTestDrawing,
    setDrawingMode: setDrawingMode,
    setDrawingSelection: setDrawingSelection,
    setCursorMode: setCursorMode,
    updateCursorFromCrosshair: updateCursorFromCrosshair,
    noteAutoZoomFromCrosshair: noteAutoZoomFromCrosshair,
    stopDrawingAutoZoom: stopDrawingAutoZoom,
    attachDrawingSyncPrimitive: attachDrawingSyncPrimitive,
    getLastRenderMeta: function () { return lastRenderMeta; }
  };
`;
