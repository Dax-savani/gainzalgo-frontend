/**
 * Pure helpers mirroring WebView SVG overlay geometry.
 * Keep formulas aligned with drawingOverlayRuntime.js.ts.
 */

export type Point2d = { x: number; y: number };

/** Liang-Barsky style clip of the parametric line through p1→p2. */
export function clippedLine(
  p1: Point2d,
  p2: Point2d,
  width: number,
  height: number,
  rayOnly: boolean,
): { start: Point2d; end: Point2d } | null {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.abs(dx) + Math.abs(dy) < 0.001) {
    return null;
  }
  let tMin = rayOnly ? 0 : -Infinity;
  let tMax = Infinity;

  const clipAxis = (origin: number, delta: number, min: number, max: number) => {
    if (Math.abs(delta) < 0.00001) {
      return origin >= min && origin <= max;
    }
    let a = (min - origin) / delta;
    let b = (max - origin) / delta;
    if (a > b) {
      const swap = a;
      a = b;
      b = swap;
    }
    tMin = Math.max(tMin, a);
    tMax = Math.min(tMax, b);
    return tMin <= tMax;
  };

  if (!clipAxis(p1.x, dx, 0, width) || !clipAxis(p1.y, dy, 0, height)) {
    return null;
  }
  return {
    start: { x: p1.x + dx * tMin, y: p1.y + dy * tMin },
    end: { x: p1.x + dx * tMax, y: p1.y + dy * tMax },
  };
}

export function arrowHeadPoints(
  from: Point2d,
  to: Point2d,
  size = 10,
): Point2d[] | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  if (length < 0.01) {
    return null;
  }
  const ux = dx / length;
  const uy = dy / length;
  const baseX = to.x - ux * size;
  const baseY = to.y - uy * size;
  const wing = size * 0.52;
  return [
    to,
    { x: baseX - uy * wing, y: baseY + ux * wing },
    { x: baseX + uy * wing, y: baseY - ux * wing },
  ];
}

/** Circle: center = A, radius = screen distance to B. */
export function circleFromAnchors(
  a: Point2d,
  b: Point2d,
): { cx: number; cy: number; r: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { cx: a.x, cy: a.y, r: Math.sqrt(dx * dx + dy * dy) };
}

/** Ellipse: axis-aligned bounds from opposite corners. */
export function ellipseFromAnchors(
  a: Point2d,
  b: Point2d,
): { cx: number; cy: number; rx: number; ry: number } {
  const left = Math.min(a.x, b.x);
  const top = Math.min(a.y, b.y);
  const width = Math.abs(b.x - a.x);
  const height = Math.abs(b.y - a.y);
  return {
    cx: left + width / 2,
    cy: top + height / 2,
    rx: width / 2,
    ry: height / 2,
  };
}

export function horizontalRayScreen(
  start: Point2d,
  plotWidth: number,
): { start: Point2d; end: Point2d } {
  return {
    start,
    end: { x: plotWidth, y: start.y },
  };
}

/** True when a screen point lies inside the plot pane (inclusive). */
export function isPointInPlotPane(
  point: Point2d,
  plotWidth: number,
  plotHeight: number,
): boolean {
  return (
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    point.x >= 0 &&
    point.y >= 0 &&
    point.x <= plotWidth &&
    point.y <= plotHeight
  );
}

/** Clamp a point into the plot pane. */
export function clipPointToPlotPane(
  point: Point2d,
  plotWidth: number,
  plotHeight: number,
): Point2d {
  return {
    x: Math.min(plotWidth, Math.max(0, point.x)),
    y: Math.min(plotHeight, Math.max(0, point.y)),
  };
}

/**
 * Selection handles must stay inside the plot pane (never over the price/time axes).
 * Returns null when the anchor is too far outside to remain useful.
 */
export function clipHandleToPlotPane(
  point: Point2d,
  plotWidth: number,
  plotHeight: number,
  margin = 6,
): Point2d | null {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    plotWidth <= margin * 2 ||
    plotHeight <= margin * 2
  ) {
    return null;
  }
  const maxOut = Math.max(plotWidth, plotHeight) * 0.05 + margin * 2;
  if (
    point.x < -maxOut ||
    point.y < -maxOut ||
    point.x > plotWidth + maxOut ||
    point.y > plotHeight + maxOut
  ) {
    return null;
  }
  return {
    x: Math.min(plotWidth - margin, Math.max(margin, point.x)),
    y: Math.min(plotHeight - margin, Math.max(margin, point.y)),
  };
}

/**
 * Clip a finite segment (trend/arrow) to the plot pane without extending it.
 * Unlike {@link clippedLine}, t is constrained to [0, 1].
 */
export function clipSegmentToPlotPane(
  a: Point2d,
  b: Point2d,
  plotWidth: number,
  plotHeight: number,
): { start: Point2d; end: Point2d } | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) + Math.abs(dy) < 0.001) {
    if (isPointInPlotPane(a, plotWidth, plotHeight)) {
      return { start: a, end: a };
    }
    return null;
  }
  let tMin = 0;
  let tMax = 1;

  const clipAxis = (origin: number, delta: number, min: number, max: number) => {
    if (Math.abs(delta) < 0.00001) {
      return origin >= min && origin <= max;
    }
    let lo = (min - origin) / delta;
    let hi = (max - origin) / delta;
    if (lo > hi) {
      const swap = lo;
      lo = hi;
      hi = swap;
    }
    tMin = Math.max(tMin, lo);
    tMax = Math.min(tMax, hi);
    return tMin <= tMax;
  };

  if (!clipAxis(a.x, dx, 0, plotWidth) || !clipAxis(a.y, dy, 0, plotHeight)) {
    return null;
  }
  return {
    start: { x: a.x + dx * tMin, y: a.y + dy * tMin },
    end: { x: a.x + dx * tMax, y: a.y + dy * tMax },
  };
}

/**
 * Lightweight Charts series.priceToCoordinate / coordinateToPrice accept and
 * return absolute market prices even when the visible scale mode is Percentage
 * or IndexedTo100 (conversion uses the series first-value base internally).
 * Drawing anchors therefore remain absolute prices across mode switches.
 */
export function priceScaleModePolicy(): {
  storesAbsolutePrices: true;
  supportedModes: readonly ['normal', 'percentage', 'indexedTo100'];
  requiresRedrawOnModeChange: true;
} {
  return {
    storesAbsolutePrices: true,
    supportedModes: ['normal', 'percentage', 'indexedTo100'],
    requiresRedrawOnModeChange: true,
  };
}

/** Coalesce invalidation flags the way the WebView overlay does. */
export function createDrawingInvalidationScheduler(
  render: () => void,
  schedule: (cb: () => void) => number = (cb) =>
    setTimeout(cb, 0) as unknown as number,
  cancel: (id: number) => void = (id) => clearTimeout(id),
): {
  invalidate: () => void;
  flush: () => void;
  dispose: () => void;
  pending: () => boolean;
} {
  let frame: number | null = null;
  const flush = () => {
    frame = null;
    render();
  };
  return {
    invalidate: () => {
      if (frame != null) {
        return;
      }
      frame = schedule(flush);
    },
    flush: () => {
      if (frame != null) {
        cancel(frame);
        frame = null;
      }
      render();
    },
    dispose: () => {
      if (frame != null) {
        cancel(frame);
        frame = null;
      }
    },
    pending: () => frame != null,
  };
}

export type DrawingTimeFields = {
  type: string;
  time?: number;
  startTime?: number;
  endTime?: number;
  aTime?: number;
  bTime?: number;
  cTime?: number;
  entryTime?: number;
  points?: Array<{ time: number; price: number }>;
};

export function collectDrawingTimes(drawing: DrawingTimeFields): number[] {
  const times: number[] = [];
  const push = (value: number | undefined) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      times.push(value);
    }
  };
  push(drawing.time);
  push(drawing.startTime);
  push(drawing.endTime);
  push(drawing.aTime);
  push(drawing.bTime);
  push(drawing.cTime);
  push(drawing.entryTime);
  if (Array.isArray(drawing.points)) {
    drawing.points.forEach((point) => push(point.time));
  }
  return times;
}

/**
 * Hide drawings that reference times beyond the replay-visible tip.
 * Does not mutate anchors; caller filters the bridge payload only.
 */
export function isDrawingWithinReplayHorizon(
  drawing: DrawingTimeFields,
  maxVisibleTime: number | null,
): boolean {
  if (maxVisibleTime == null) {
    return true;
  }
  const times = collectDrawingTimes(drawing);
  if (times.length === 0) {
    return true;
  }
  return times.every((time) => time <= maxVisibleTime);
}

/** Cursor modes that must remain visually distinct. */
export type ChartCursorMode = 'cursor' | 'dot' | 'arrow';

export function describeCursorMode(mode: ChartCursorMode): {
  crosshairMode: 'Normal' | 'Magnet' | 'Hidden';
  showPointMarker: boolean;
  showArrowMarker: boolean;
  linesVisible: boolean;
} {
  if (mode === 'dot') {
    return {
      crosshairMode: 'Magnet',
      showPointMarker: true,
      showArrowMarker: false,
      linesVisible: false,
    };
  }
  if (mode === 'arrow') {
    return {
      crosshairMode: 'Hidden',
      showPointMarker: false,
      showArrowMarker: true,
      linesVisible: false,
      };
  }
  return {
    crosshairMode: 'Normal',
    showPointMarker: false,
    showArrowMarker: false,
    linesVisible: true,
  };
}
