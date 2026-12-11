import type { DrawingCategory, DrawingToolDefinition, DrawingToolId } from '../types/drawings';

/**
 * Final assessment Drawing tools scope: two categories, four tools.
 * Advanced Phase 04B catalog entries remain typed but supported:false
 * so they cannot appear in search, sheets, or selection.
 */
export const DRAWING_CATEGORY_ORDER: readonly DrawingCategory[] = [
  'Cursors',
  'Lines and Arrows',
] as const;

export const FINAL_SUPPORTED_DRAWING_TOOL_IDS = [
  'cursor',
  'horizontalLine',
  'trendLine',
  'verticalLine',
] as const satisfies readonly DrawingToolId[];

export type FinalSupportedDrawingToolId =
  (typeof FINAL_SUPPORTED_DRAWING_TOOL_IDS)[number];

export const FIB_RETRACEMENT_RATIOS = [
  0, 0.236, 0.382, 0.5, 0.618, 0.786, 1,
] as const;

export const FIB_EXTENSION_RATIOS = [
  0.618, 1, 1.272, 1.618, 2, 2.618,
] as const;

export const FREEHAND_MAX_POINTS = 200;
export const DRAWING_TEXT_MAX_LENGTH = 120;
export const UNDO_HISTORY_LIMIT = 80;

/**
 * Full tool registry. Only supported:true entries are user-facing.
 * Retained unsupported definitions keep typing/history safe for session
 * drawings created before this scope reduction.
 */
export const DRAWING_TOOLS_CATALOG: readonly DrawingToolDefinition[] = [
  {
    id: 'cursor',
    label: 'Cross',
    category: 'Cursors',
    supported: true,
    anchors: 0,
    glyph: '+',
    instruction: 'Normal crosshair inspection.',
    description: 'Crosshair mode',
  },
  {
    id: 'dot',
    label: 'Dot',
    category: 'Cursors',
    supported: false,
    anchors: 0,
    glyph: '•',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Point cursor',
  },
  {
    id: 'arrow',
    label: 'Arrow',
    category: 'Cursors',
    supported: false,
    anchors: 0,
    glyph: '↖',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Pointer cursor',
  },
  {
    id: 'eraser',
    label: 'Eraser',
    category: 'Cursors',
    supported: false,
    anchors: 0,
    glyph: '⌫',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Delete a drawing',
  },
  {
    id: 'arrowLine',
    label: 'Arrow line',
    category: 'Lines and Arrows',
    supported: false,
    anchors: 2,
    glyph: '→',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Line with terminal arrow',
  },
  {
    id: 'doubleArrow',
    label: 'Double arrow',
    category: 'Lines and Arrows',
    supported: false,
    anchors: 2,
    glyph: '↔',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Line with both arrowheads',
  },
  {
    id: 'trendLine',
    label: 'Trend line',
    category: 'Lines and Arrows',
    supported: true,
    anchors: 2,
    glyph: '/',
    instruction: 'Select two time/price anchors.',
    description: 'Two-point segment',
  },
  {
    id: 'ray',
    label: 'Ray',
    category: 'Lines and Arrows',
    supported: false,
    anchors: 2,
    glyph: '╱',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Extends through second point',
  },
  {
    id: 'extendedLine',
    label: 'Extended line',
    category: 'Lines and Arrows',
    supported: false,
    anchors: 2,
    glyph: '─',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Infinite line through two points',
  },
  {
    id: 'horizontalLine',
    label: 'Horizontal line',
    category: 'Lines and Arrows',
    supported: true,
    anchors: 1,
    glyph: '—',
    instruction: 'Tap the chart to place a horizontal line.',
    description: 'Price-anchored line',
  },
  {
    id: 'horizontalRay',
    label: 'Horizontal ray',
    category: 'Lines and Arrows',
    supported: false,
    anchors: 1,
    glyph: '⟶',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Extends forward in time',
  },
  {
    id: 'verticalLine',
    label: 'Vertical line',
    category: 'Lines and Arrows',
    supported: true,
    anchors: 1,
    glyph: '|',
    instruction: 'Tap the chart to place a vertical line.',
    description: 'Time-anchored line',
  },
  {
    id: 'fibRetracement',
    label: 'Fib retracement',
    category: 'Fibonacci',
    supported: false,
    anchors: 2,
    glyph: 'ƒ',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Retracement levels',
  },
  {
    id: 'fibExtension',
    label: 'Fib extension',
    category: 'Fibonacci',
    supported: false,
    anchors: 3,
    glyph: 'ƒ+',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Projected extension levels',
  },
  {
    id: 'abcdPattern',
    label: 'ABCD pattern',
    category: 'Patterns',
    supported: false,
    anchors: 4,
    glyph: 'ABCD',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Manual four-point annotation',
  },
  {
    id: 'trianglePattern',
    label: 'Triangle pattern',
    category: 'Patterns',
    supported: false,
    anchors: 3,
    glyph: '△',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Manual triangle pattern annotation',
  },
  {
    id: 'longPosition',
    label: 'Long position',
    category: 'Prediction',
    supported: false,
    anchors: 3,
    glyph: 'L',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Manual long planning zone',
  },
  {
    id: 'shortPosition',
    label: 'Short position',
    category: 'Prediction',
    supported: false,
    anchors: 3,
    glyph: 'S',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Manual short planning zone',
  },
  {
    id: 'circle',
    label: 'Circle',
    category: 'Shapes',
    supported: false,
    anchors: 2,
    glyph: '○',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Center and edge circle',
  },
  {
    id: 'roundedRectangle',
    label: 'Rounded rectangle',
    category: 'Shapes',
    supported: false,
    anchors: 2,
    glyph: '▢',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Rounded rectangle',
  },
  {
    id: 'rectangle',
    label: 'Rectangle',
    category: 'Shapes',
    supported: false,
    anchors: 2,
    glyph: '▭',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Rectangle',
  },
  {
    id: 'ellipse',
    label: 'Ellipse',
    category: 'Shapes',
    supported: false,
    anchors: 2,
    glyph: '⬭',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Ellipse',
  },
  {
    id: 'triangle',
    label: 'Triangle',
    category: 'Shapes',
    supported: false,
    anchors: 3,
    glyph: '▲',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Filled triangle shape',
  },
  {
    id: 'freehand',
    label: 'Freehand drawing',
    category: 'Annotations',
    supported: false,
    anchors: 0,
    glyph: '~',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Freehand stroke',
  },
  {
    id: 'checkmark',
    label: 'Checkmark',
    category: 'Annotations',
    supported: false,
    anchors: 1,
    glyph: '✓',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Checkmark marker',
  },
  {
    id: 'crossMarker',
    label: 'Cross marker',
    category: 'Annotations',
    supported: false,
    anchors: 1,
    glyph: '✕',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Cross marker',
  },
  {
    id: 'upArrow',
    label: 'Up arrow',
    category: 'Annotations',
    supported: false,
    anchors: 1,
    glyph: '↑',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Up arrow marker',
  },
  {
    id: 'downArrow',
    label: 'Down arrow',
    category: 'Annotations',
    supported: false,
    anchors: 1,
    glyph: '↓',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Down arrow marker',
  },
  {
    id: 'text',
    label: 'Text',
    category: 'Annotations',
    supported: false,
    anchors: 1,
    glyph: 'T',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Text annotation',
  },
  {
    id: 'note',
    label: 'Note',
    category: 'Annotations',
    supported: false,
    anchors: 1,
    glyph: 'N',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Note annotation',
  },
  {
    id: 'priceRange',
    label: 'Price range',
    category: 'Measure',
    supported: false,
    anchors: 2,
    glyph: '↕',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Absolute and percent price change',
  },
  {
    id: 'dateRange',
    label: 'Date range',
    category: 'Measure',
    supported: false,
    anchors: 2,
    glyph: '↔',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Elapsed time',
  },
  {
    id: 'priceDateRange',
    label: 'Price and date range',
    category: 'Measure',
    supported: false,
    anchors: 2,
    glyph: '⤢',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Combined price and time measure',
  },
  {
    id: 'measure',
    label: 'Measure',
    category: 'Measure',
    supported: false,
    anchors: 2,
    glyph: '⌖',
    instruction: 'Unavailable in the current assessment build.',
    description: 'Temporary measurement',
  },
] as const;

export function getDrawingToolDefinition(
  id: string,
): DrawingToolDefinition | undefined {
  return DRAWING_TOOLS_CATALOG.find((tool) => tool.id === id);
}

export function isSupportedDrawingToolId(id: string): boolean {
  const def = getDrawingToolDefinition(id);
  return def?.supported === true;
}

export function getSupportedDrawingTools(): DrawingToolDefinition[] {
  return DRAWING_TOOLS_CATALOG.filter((tool) => tool.supported);
}
