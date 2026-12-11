/**
 * Pure helpers for interactive bottom-sheet drag-to-dismiss.
 * Keeps thresholds testable without mounting React Native gesture state.
 */

export const SHEET_DISMISS_DISTANCE_PX = 120;
export const SHEET_DISMISS_VELOCITY = 1.15;
export const SHEET_DRAG_ACTIVATION_PX = 8;
export const SHEET_TAP_SLOP_PX = 10;

export function clampSheetDragOffset(dy: number): number {
  if (!Number.isFinite(dy) || dy <= 0) {
    return 0;
  }
  return dy;
}

/** Backdrop opacity 1 → 0 as the sheet is dragged downward. */
export function sheetBackdropOpacityForDrag(
  dragOffset: number,
  sheetHeight: number,
): number {
  const height = Math.max(1, sheetHeight);
  const progress = clampSheetDragOffset(dragOffset) / height;
  return Math.max(0, Math.min(1, 1 - progress));
}

export function shouldDismissSheetDrag(input: {
  dy: number;
  vy: number;
  distanceThreshold?: number;
  velocityThreshold?: number;
}): boolean {
  const distance = input.distanceThreshold ?? SHEET_DISMISS_DISTANCE_PX;
  const velocity = input.velocityThreshold ?? SHEET_DISMISS_VELOCITY;
  return input.dy >= distance || input.vy >= velocity;
}

export function shouldSheetDragActivate(input: {
  dy: number;
  dx: number;
  scrollOffset: number;
  fromDragChrome: boolean;
  activationPx?: number;
}): boolean {
  const activation = input.activationPx ?? SHEET_DRAG_ACTIVATION_PX;
  if (input.dy < activation) {
    return false;
  }
  if (Math.abs(input.dy) <= Math.abs(input.dx)) {
    return false;
  }
  if (input.fromDragChrome) {
    return true;
  }
  // Content pull-to-dismiss only at the top of the scroll view.
  return input.scrollOffset <= 1;
}

export function isSheetHandleTap(input: {
  dy: number;
  dx: number;
  tapSlop?: number;
}): boolean {
  const slop = input.tapSlop ?? SHEET_TAP_SLOP_PX;
  return Math.abs(input.dy) < slop && Math.abs(input.dx) < slop;
}

export type SheetDismissPhase =
  | 'idle'
  | 'dragging'
  | 'settling'
  | 'dismissing'
  | 'hidden';

export function canStartSheetDismiss(phase: SheetDismissPhase): boolean {
  return phase === 'idle' || phase === 'settling';
}

export function sheetDismissCloseAllowed(phase: SheetDismissPhase): boolean {
  return phase !== 'dismissing' && phase !== 'hidden';
}

/**
 * When parent `visible` flips false, only start a hide animation if the sheet
 * did not already dismiss itself (which notifies onClose and would otherwise
 * re-run exit from translateY=0 — the Phase 09C.3A flicker).
 */
export function shouldRunExternalHideAnimation(input: {
  becameHidden: boolean;
  phase: SheetDismissPhase;
  alreadyNotifiedClose: boolean;
}): boolean {
  if (!input.becameHidden) {
    return false;
  }
  if (input.alreadyNotifiedClose) {
    return false;
  }
  if (input.phase === 'dismissing' || input.phase === 'hidden') {
    return false;
  }
  return true;
}

/** Whether a dismiss gesture may animate closed, or must gate via onClose only. */
export function shouldAnimateSheetDismiss(canDismiss?: () => boolean): boolean {
  if (!canDismiss) {
    return true;
  }
  return canDismiss();
}

/**
 * Android passes touches through fully transparent views to siblings underneath
 * (e.g. ScrollView). Chart options avoids this via the solid handle fill;
 * header chrome must use an opaque sheet-colored fill for empty-space drags.
 */
export function sheetChromeNeedsOpaqueHitFill(input: {
  showHandle: boolean;
  hasTitleRow: boolean;
}): boolean {
  return input.hasTitleRow || !input.showHandle;
}
