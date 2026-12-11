import type {
  ChartDrawing,
  ChartPoint,
  DrawingAppearance,
  HorizontalLineDrawing,
  TwoPointLineDrawing,
  VerticalLineDrawing,
} from '../types/drawings';

export type DrawingHitTarget =
  | { kind: 'empty' }
  | { kind: 'body'; drawingId: string }
  | { kind: 'handle'; drawingId: string; handleIndex: 0 | 1 };

export type DrawingGestureMode =
  | 'idle'
  | 'placing'
  | 'selected'
  | 'dragging-anchor'
  | 'dragging-body';

/** Supported interactive drawings in Phase 09C.2. */
export function isEditableDrawingType(
  type: string,
): type is 'trendLine' | 'horizontalLine' | 'verticalLine' {
  return (
    type === 'trendLine' ||
    type === 'horizontalLine' ||
    type === 'verticalLine'
  );
}

export function cloneDrawing<T extends ChartDrawing>(drawing: T): T {
  return JSON.parse(JSON.stringify(drawing)) as T;
}

export function drawingsEqual(a: ChartDrawing, b: ChartDrawing): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function getDrawingHandles(drawing: ChartDrawing): ChartPoint[] {
  switch (drawing.type) {
    case 'trendLine':
      return [
        { time: drawing.startTime, price: drawing.startPrice },
        { time: drawing.endTime, price: drawing.endPrice },
      ];
    case 'horizontalLine':
      // Synthetic time anchors are not stored; UI uses screen ends.
      return [{ time: 0, price: drawing.price }];
    case 'verticalLine':
      return [{ time: drawing.time, price: 0 }];
    default:
      return [];
  }
}

export function buildTrendPreview(options: {
  id?: string;
  symbol: string;
  start: ChartPoint;
  end: ChartPoint;
  appearance: DrawingAppearance;
}): TwoPointLineDrawing {
  return {
    id: options.id ?? '__preview_trend__',
    type: 'trendLine',
    symbol: options.symbol,
    appearance: options.appearance,
    createdAt: 0,
    locked: false,
    startTime: options.start.time,
    startPrice: options.start.price,
    endTime: options.end.time,
    endPrice: options.end.price,
  };
}

export function updateDrawingAnchor(
  drawing: ChartDrawing,
  handleIndex: 0 | 1,
  point: ChartPoint,
): ChartDrawing | null {
  if (drawing.locked) {
    return null;
  }
  if (drawing.type === 'trendLine') {
    if (handleIndex === 0) {
      if (
        point.time === drawing.endTime &&
        point.price === drawing.endPrice
      ) {
        return null;
      }
      return {
        ...drawing,
        startTime: point.time,
        startPrice: point.price,
      };
    }
    if (
      point.time === drawing.startTime &&
      point.price === drawing.startPrice
    ) {
      return null;
    }
    return {
      ...drawing,
      endTime: point.time,
      endPrice: point.price,
    };
  }
  if (drawing.type === 'horizontalLine') {
    return { ...drawing, price: point.price };
  }
  if (drawing.type === 'verticalLine') {
    return { ...drawing, time: point.time };
  }
  return null;
}

/**
 * Translate a drawing by a time/price delta from the gesture origin.
 * Horizontal lines ignore time delta; vertical lines ignore price delta.
 */
export function translateDrawing(
  drawing: ChartDrawing,
  delta: { time: number; price: number },
): ChartDrawing | null {
  if (drawing.locked) {
    return null;
  }
  if (drawing.type === 'trendLine') {
    return {
      ...drawing,
      startTime: drawing.startTime + delta.time,
      startPrice: drawing.startPrice + delta.price,
      endTime: drawing.endTime + delta.time,
      endPrice: drawing.endPrice + delta.price,
    };
  }
  if (drawing.type === 'horizontalLine') {
    return {
      ...drawing,
      price: drawing.price + delta.price,
    };
  }
  if (drawing.type === 'verticalLine') {
    return {
      ...drawing,
      time: drawing.time + delta.time,
    };
  }
  return null;
}

export function applyDrawingAppearance(
  drawing: ChartDrawing,
  patch: Partial<DrawingAppearance>,
): ChartDrawing {
  return {
    ...drawing,
    appearance: {
      ...drawing.appearance,
      ...patch,
    },
  };
}

export function setDrawingLocked(
  drawing: ChartDrawing,
  locked: boolean,
): ChartDrawing {
  return { ...drawing, locked };
}

/** Locked drawings stay selectable; style + delete remain available. */
export function lockedDrawingPolicy() {
  return {
    selectable: true as const,
    movable: false as const,
    anchorsEditable: false as const,
    styleEditable: true as const,
    deletable: true as const,
  };
}

export function replaceDrawingInList(
  drawings: ChartDrawing[],
  next: ChartDrawing,
): ChartDrawing[] {
  return drawings.map((item) => (item.id === next.id ? next : item));
}

export function isHorizontalLine(
  drawing: ChartDrawing,
): drawing is HorizontalLineDrawing {
  return drawing.type === 'horizontalLine';
}

export function isVerticalLine(
  drawing: ChartDrawing,
): drawing is VerticalLineDrawing {
  return drawing.type === 'verticalLine';
}

export function isTrendLine(
  drawing: ChartDrawing,
): drawing is TwoPointLineDrawing & { type: 'trendLine' } {
  return drawing.type === 'trendLine';
}
