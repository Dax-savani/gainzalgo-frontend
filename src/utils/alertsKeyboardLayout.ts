/**
 * Alerts-facing keyboard helpers — delegates to the shared sheet viewport math.
 * Kept so existing imports/tests continue to resolve.
 */

import {
  computeSheetKeyboardViewport,
  focusedFieldScrollY,
  resolveKeyboardTopY,
  shouldDismissKeyboardBeforeSheetClose,
  SHEET_KEYBOARD_MIN_HEIGHT_PX,
} from './sheetKeyboardLayout';

export const ALERTS_SHEET_CHROME_RESERVE_PX = 280;
export const ALERTS_MIN_BODY_HEIGHT_PX = 120;
export const ALERTS_MIN_SHEET_HEIGHT_PX = SHEET_KEYBOARD_MIN_HEIGHT_PX;

export {
  resolveKeyboardTopY,
  computeKeyboardOverlap,
  computeSheetKeyboardViewport,
} from './sheetKeyboardLayout';

export type AlertsSheetViewport = {
  availableViewport: number;
  sheetMaxHeight: number;
  bottomReserve: number;
  bodyMaxHeight: number;
};

export function computeAlertsSheetViewport(options: {
  windowHeight: number;
  safeAreaTop: number;
  safeAreaBottom: number;
  keyboardHeight: number;
  keyboardScreenY?: number | null;
  maxHeightRatio: number;
  sheetFrameChrome: number;
  pinnedContentChrome: number;
  minBodyHeight?: number;
  minSheetHeight?: number;
  /** Measured Modal root height when available. */
  modalHeight?: number;
}): AlertsSheetViewport {
  const minBody = options.minBodyHeight ?? ALERTS_MIN_BODY_HEIGHT_PX;
  const shared = computeSheetKeyboardViewport({
    modalHeight: options.modalHeight ?? options.windowHeight,
    safeAreaTop: options.safeAreaTop,
    safeAreaBottom: options.safeAreaBottom,
    keyboardHeight: options.keyboardHeight,
    keyboardScreenY: options.keyboardScreenY,
    maxHeightRatio: options.maxHeightRatio,
    minSheetHeight: options.minSheetHeight ?? ALERTS_MIN_SHEET_HEIGHT_PX,
  });
  const frame = Math.max(0, options.sheetFrameChrome || 0);
  const pinned = Math.max(0, options.pinnedContentChrome || 0);
  return {
    availableViewport: shared.availableViewport,
    sheetMaxHeight: shared.sheetMaxHeight,
    bottomReserve: shared.bottomReserve,
    bodyMaxHeight: Math.max(
      minBody,
      shared.sheetMaxHeight - frame - pinned,
    ),
  };
}

export function alertsBodyMaxHeight(options: {
  windowHeight: number;
  chromeReserve?: number;
  minBodyHeight?: number;
  keyboardHeight?: number;
  safeAreaTop?: number;
  maxHeightRatio?: number;
  keyboardScreenY?: number | null;
  sheetFrameChrome?: number;
  pinnedContentChrome?: number;
}): number {
  return computeAlertsSheetViewport({
    windowHeight: options.windowHeight,
    safeAreaTop: options.safeAreaTop ?? 0,
    safeAreaBottom: 0,
    keyboardHeight: options.keyboardHeight ?? 0,
    keyboardScreenY: options.keyboardScreenY,
    maxHeightRatio: options.maxHeightRatio ?? 0.9,
    sheetFrameChrome: options.sheetFrameChrome ?? 0,
    pinnedContentChrome:
      options.pinnedContentChrome ??
      options.chromeReserve ??
      ALERTS_SHEET_CHROME_RESERVE_PX,
    minBodyHeight: options.minBodyHeight,
  }).bodyMaxHeight;
}

export function shouldDismissAlertsKeyboardFirst(
  keyboardVisible: boolean,
): boolean {
  return shouldDismissKeyboardBeforeSheetClose(keyboardVisible);
}

export function alertsFocusedFieldScrollY(options: {
  fieldY: number;
  bodyHeight: number;
  topMargin?: number;
}): number {
  return focusedFieldScrollY({
    fieldY: options.fieldY,
    topMargin: options.topMargin,
  });
}
