/**
 * Drawing tools panel layout helpers (website-style two-column grid).
 */

export const DRAWING_TOOLS_LAYOUT = {
  panelMaxHeightRatio: 0.85,
  panelTopRadius: 16,
  panelBackground: '#10141E',
  panelBorder: 'rgba(255,255,255,0.2)',
  outerPadding: 16,
  headerBottomMargin: 12,
  searchHeight: 44,
  searchRadius: 8,
  searchBottomMargin: 12,
  categoryRowHeight: 49,
  categorySeparator: 'rgba(255,255,255,0.15)',
  toolVisibleHeight: 36,
  toolRadius: 12,
  toolBackground: '#050508',
  toolGap: 8,
  footerGap: 8,
  singleColumnBelowWidth: 320,
} as const;

/** Final assessment category order — only these two categories are rendered. */
export const DRAWING_CATEGORY_ORDER = [
  'Cursors',
  'Lines and Arrows',
] as const;

export type DrawingCategoryName = (typeof DRAWING_CATEGORY_ORDER)[number];

export function resolveDrawingToolColumns(width: number): 1 | 2 {
  return width < DRAWING_TOOLS_LAYOUT.singleColumnBelowWidth ? 1 : 2;
}

export function chunkToolsIntoRows<T>(
  tools: readonly T[],
  columns: 1 | 2,
): T[][] {
  if (columns === 1) {
    return tools.map((tool) => [tool]);
  }
  const rows: T[][] = [];
  for (let i = 0; i < tools.length; i += 2) {
    rows.push(tools.slice(i, i + 2));
  }
  return rows;
}

/** Header action order: Chart options (ellipsis) then Drawing tools. */
export const CHART_HEADER_ACTION_ORDER = [
  'chartOptions',
  'drawingTools',
] as const;
