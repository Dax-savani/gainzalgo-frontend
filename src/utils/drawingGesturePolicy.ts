/**
 * Overlay pointer-capture policy for Phase 09C.2 gesture fixes.
 *
 * Placement must NOT cover the chart with pointer-events — Lightweight Charts
 * needs raw touches for pinch zoom and axis scaling. Selection/editing capture
 * is limited to single-finger handle/body drags and yields on multi-touch.
 */

export type DrawingOverlayMode =
  | 'idle'
  | 'freehand'
  | 'erasing'
  | 'placing'
  | 'selected'
  | 'editing';

/**
 * Modes where the full-pane capture layer uses pointer-events:auto.
 * Selection and editing stay capture-free — handle/body drags use the wrap
 * hit router + element pointer capture without covering the chart pane.
 */
export function drawingOverlayShouldCapturePointers(
  mode: DrawingOverlayMode | string,
): boolean {
  return mode === 'freehand';
}

/** Modes that may intercept a single-finger hit on a drawing handle/body. */
export function drawingOverlayShouldRouteSelectedHits(
  mode: DrawingOverlayMode | string,
): boolean {
  return mode === 'selected';
}

/** True while an anchor/body drag may be in progress (wrap-routed). */
export function drawingOverlayIsEditing(mode: DrawingOverlayMode | string): boolean {
  return mode === 'editing';
}

/**
 * Temporarily lock LWC pan/pinch/axis scale during placement or active edit.
 * Selected/idle must remain unlocked. Does not mutate CHART_ZOOM_CONFIG.
 * Programmatic horizontal drawing auto-zoom is the only exception while locked.
 */
export function drawingModeLocksChartInteraction(
  mode: DrawingOverlayMode | string,
): boolean {
  return (
    mode === 'placing' ||
    mode === 'editing' ||
    mode === 'freehand' ||
    mode === 'awaitingText' ||
    mode === 'measurePreview'
  );
}

/**
 * Map store interaction → overlay mode.
 * Placing stays capture-free; active anchor/body drags use `editing`.
 */
export function toDrawingOverlayMode(input: {
  interactionKind: string;
  selectedDrawingId: string | null;
}): DrawingOverlayMode {
  const { interactionKind, selectedDrawingId } = input;
  if (interactionKind === 'freehand') {
    return 'freehand';
  }
  if (interactionKind === 'erasing') {
    return 'erasing';
  }
  if (
    interactionKind === 'dragging-anchor' ||
    interactionKind === 'dragging-body'
  ) {
    return 'editing';
  }
  if (
    interactionKind === 'placing' ||
    interactionKind === 'awaitingText' ||
    interactionKind === 'measurePreview'
  ) {
    return 'placing';
  }
  if (selectedDrawingId) {
    return 'selected';
  }
  return 'idle';
}
