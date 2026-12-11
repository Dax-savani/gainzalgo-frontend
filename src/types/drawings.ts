import type { DrawingLineStyle } from './chartPreferences';

/** All Phase 04B tool ids (only supported=true tools appear in UI). */
export type DrawingToolId =
  | 'cursor'
  | 'dot'
  | 'arrow'
  | 'eraser'
  | 'arrowLine'
  | 'doubleArrow'
  | 'trendLine'
  | 'ray'
  | 'extendedLine'
  | 'horizontalLine'
  | 'horizontalRay'
  | 'verticalLine'
  | 'fibRetracement'
  | 'fibExtension'
  | 'abcdPattern'
  | 'trianglePattern'
  | 'longPosition'
  | 'shortPosition'
  | 'circle'
  | 'roundedRectangle'
  | 'rectangle'
  | 'ellipse'
  | 'triangle'
  | 'freehand'
  | 'checkmark'
  | 'crossMarker'
  | 'upArrow'
  | 'downArrow'
  | 'text'
  | 'note'
  | 'priceRange'
  | 'dateRange'
  | 'priceDateRange'
  | 'measure';

export type DrawingCategory =
  | 'Cursors'
  | 'Lines and Arrows'
  | 'Fibonacci'
  | 'Patterns'
  | 'Prediction'
  | 'Shapes'
  | 'Annotations'
  | 'Measure';

export interface DrawingAppearance {
  color: string;
  lineWidth: number;
  opacity: number;
  lineStyle: DrawingLineStyle;
}

export interface ChartPoint {
  time: number;
  price: number;
}

export interface DrawingBase {
  id: string;
  symbol: string;
  appearance: DrawingAppearance;
  createdAt: number;
  /** When true, anchors/body cannot be dragged; style + delete remain allowed. */
  locked?: boolean;
}

export interface HorizontalLineDrawing extends DrawingBase {
  type: 'horizontalLine';
  price: number;
}

export interface VerticalLineDrawing extends DrawingBase {
  type: 'verticalLine';
  time: number;
}

export interface TwoPointLineDrawing extends DrawingBase {
  type:
    | 'trendLine'
    | 'arrowLine'
    | 'doubleArrow'
    | 'ray'
    | 'extendedLine'
    | 'horizontalRay';
  startTime: number;
  startPrice: number;
  endTime: number;
  endPrice: number;
}

export interface FibRetracementDrawing extends DrawingBase {
  type: 'fibRetracement';
  startTime: number;
  startPrice: number;
  endTime: number;
  endPrice: number;
}

export interface FibExtensionDrawing extends DrawingBase {
  type: 'fibExtension';
  aTime: number;
  aPrice: number;
  bTime: number;
  bPrice: number;
  cTime: number;
  cPrice: number;
}

export interface AbcdPatternDrawing extends DrawingBase {
  type: 'abcdPattern';
  points: [ChartPoint, ChartPoint, ChartPoint, ChartPoint];
}

export interface TrianglePatternDrawing extends DrawingBase {
  type: 'trianglePattern';
  points: [ChartPoint, ChartPoint, ChartPoint];
}

export interface PositionDrawing extends DrawingBase {
  type: 'longPosition' | 'shortPosition';
  entryTime: number;
  entryPrice: number;
  targetPrice: number;
  stopPrice: number;
  endTime: number;
}

export interface RectLikeDrawing extends DrawingBase {
  type: 'rectangle' | 'roundedRectangle' | 'ellipse' | 'circle';
  startTime: number;
  startPrice: number;
  endTime: number;
  endPrice: number;
}

export interface TriangleShapeDrawing extends DrawingBase {
  type: 'triangle';
  points: [ChartPoint, ChartPoint, ChartPoint];
}

export interface MarkerDrawing extends DrawingBase {
  type: 'checkmark' | 'crossMarker' | 'upArrow' | 'downArrow';
  time: number;
  price: number;
}

export interface TextAnnotationDrawing extends DrawingBase {
  type: 'text' | 'note';
  time: number;
  price: number;
  text: string;
}

export interface FreehandDrawing extends DrawingBase {
  type: 'freehand';
  points: ChartPoint[];
}

export interface PriceRangeDrawing extends DrawingBase {
  type: 'priceRange';
  time: number;
  startPrice: number;
  endPrice: number;
}

export interface DateRangeDrawing extends DrawingBase {
  type: 'dateRange';
  startTime: number;
  endTime: number;
  price: number;
}

export interface PriceDateRangeDrawing extends DrawingBase {
  type: 'priceDateRange';
  startTime: number;
  startPrice: number;
  endTime: number;
  endPrice: number;
}

export type ChartDrawing =
  | HorizontalLineDrawing
  | VerticalLineDrawing
  | TwoPointLineDrawing
  | FibRetracementDrawing
  | FibExtensionDrawing
  | AbcdPatternDrawing
  | TrianglePatternDrawing
  | PositionDrawing
  | RectLikeDrawing
  | TriangleShapeDrawing
  | MarkerDrawing
  | TextAnnotationDrawing
  | FreehandDrawing
  | PriceRangeDrawing
  | DateRangeDrawing
  | PriceDateRangeDrawing;

export type DrawingType = ChartDrawing['type'];

export type DrawingInteractionMode =
  | { kind: 'idle' }
  | {
      kind: 'placing';
      tool: DrawingToolId;
      anchors: ChartPoint[];
      required: number;
      /** Live rubber-band end while waiting for the second Trend line tap. */
      previewEnd?: ChartPoint | null;
    }
  | {
      kind: 'dragging-anchor';
      drawingId: string;
      handleIndex: 0 | 1;
      before: ChartDrawing;
    }
  | {
      kind: 'dragging-body';
      drawingId: string;
      before: ChartDrawing;
      origin: ChartPoint;
    }
  | { kind: 'erasing' }
  | { kind: 'freehand'; points: ChartPoint[] }
  | {
      kind: 'awaitingText';
      tool: 'text' | 'note';
      time: number;
      price: number;
    }
  | {
      kind: 'measurePreview';
      start: ChartPoint;
      end?: ChartPoint;
    };

export type DrawingHistoryAction =
  | { type: 'add'; drawing: ChartDrawing }
  | { type: 'remove'; drawing: ChartDrawing }
  | { type: 'clear'; drawings: ChartDrawing[] }
  | { type: 'update'; before: ChartDrawing; after: ChartDrawing };

export interface DrawingToolDefinition {
  id: DrawingToolId;
  label: string;
  category: DrawingCategory;
  supported: boolean;
  /** Required chart anchors before commit (0 for cursor/eraser). */
  anchors: number;
  /** Glyph used in the compact tool grid. */
  glyph: string;
  instruction: string;
  description: string;
}
