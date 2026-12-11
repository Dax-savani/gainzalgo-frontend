import type { ChartDrawingBridgeItem } from '../types/chart';
import type { DrawingLineStyle } from '../types/chartPreferences';
import type { ChartDrawing } from '../types/drawings';

const LINE_STYLE_MAP: Record<DrawingLineStyle, number> = {
  solid: 0,
  dotted: 1,
  dashed: 2,
};

function toLineStyle(style: DrawingLineStyle): number {
  return LINE_STYLE_MAP[style] ?? 0;
}

function withAlpha(hex: string, opacity: number): string {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) {
    return hex;
  }
  const alpha = Math.round(Math.min(1, Math.max(0, opacity)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${normalized}${alpha}`;
}

/**
 * Serializes committed drawings for the WebView SVG overlay renderer.
 * Passes through typed fields; the WebView ignores unknown shapes safely.
 */
export function toDrawingBridgeItems(
  drawings: ChartDrawing[],
): ChartDrawingBridgeItem[] {
  return drawings.map((drawing) => {
    const appearance = {
      color: withAlpha(drawing.appearance.color, drawing.appearance.opacity),
      lineWidth: drawing.appearance.lineWidth,
      lineStyle: toLineStyle(drawing.appearance.lineStyle),
      opacity: drawing.appearance.opacity,
    };
    return {
      ...drawing,
      ...appearance,
      locked: Boolean(drawing.locked),
    } as ChartDrawingBridgeItem;
  });
}

/** Serialize a single ephemeral preview drawing (never written to history). */
export function toDrawingBridgePreview(
  drawing: ChartDrawing | null,
): ChartDrawingBridgeItem | null {
  if (!drawing) {
    return null;
  }
  return toDrawingBridgeItems([drawing])[0] ?? null;
}
