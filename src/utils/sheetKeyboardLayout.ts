/**
 * Shared bottom-sheet keyboard viewport math.
 *
 * Single compensation path for input-enabled sheets:
 * - Cap sheet height to the space between the top safe area and the keyboard top.
 * - Reserve only the keyboard OVERLAP into the modal — not the raw keyboard
 *   height when Android already resized the window (`softwareKeyboardLayoutMode`).
 * - Never combine with KeyboardAvoidingView padding.
 */

export const SHEET_KEYBOARD_MIN_HEIGHT_PX = 200;

export type SheetKeyboardViewport = {
  /** Visible modal height used for ratio caps. */
  modalHeight: number;
  /** Keyboard top in the same space as the modal (clamped). */
  keyboardTop: number;
  /** Space from safe-area top to keyboard top. */
  availableViewport: number;
  /** Max sheet frame height. */
  sheetMaxHeight: number;
  /**
   * Bottom padding outside the sheet so it sits above the keyboard.
   * 0 when the modal/window already excludes the keyboard.
   */
  bottomReserve: number;
  /** True when keyboard height/overlap is active. */
  keyboardVisible: boolean;
  /** Whether the modal appears already resized around the keyboard. */
  windowAlreadyResized: boolean;
};

/**
 * Keyboard top edge relative to the current modal/window height.
 * Prefer Keyboard event `endCoordinates.screenY`.
 */
export function resolveKeyboardTopY(options: {
  modalHeight: number;
  keyboardHeight: number;
  keyboardScreenY?: number | null;
}): number {
  const modalHeight = Math.max(0, options.modalHeight || 0);
  const keyboardHeight = Math.max(0, options.keyboardHeight || 0);
  if (keyboardHeight <= 0 || modalHeight <= 0) {
    return modalHeight;
  }
  if (
    options.keyboardScreenY != null &&
    Number.isFinite(options.keyboardScreenY)
  ) {
    // If screenY is at/below the modal bottom, the window already excluded the
    // keyboard — treat the keyboard top as the modal bottom (no extra overlap).
    return Math.min(modalHeight, Math.max(0, options.keyboardScreenY));
  }
  return Math.max(0, modalHeight - keyboardHeight);
}

/**
 * How much of the keyboard covers the modal bottom.
 * 0 when Android already resized the window so the keyboard sits outside.
 */
export function computeKeyboardOverlap(options: {
  modalHeight: number;
  modalTop?: number;
  keyboardTop: number;
}): number {
  const modalHeight = Math.max(0, options.modalHeight || 0);
  const modalTop = Math.max(0, options.modalTop || 0);
  const keyboardTop = Number.isFinite(options.keyboardTop)
    ? options.keyboardTop
    : modalTop + modalHeight;
  const modalBottom = modalTop + modalHeight;
  return Math.max(0, modalBottom - keyboardTop);
}

export function computeSheetKeyboardViewport(options: {
  /** Measured Modal root height, or current window height. */
  modalHeight: number;
  modalTop?: number;
  safeAreaTop: number;
  safeAreaBottom?: number;
  keyboardHeight: number;
  keyboardScreenY?: number | null;
  maxHeightRatio: number;
  minSheetHeight?: number;
}): SheetKeyboardViewport {
  const minSheet = options.minSheetHeight ?? SHEET_KEYBOARD_MIN_HEIGHT_PX;
  const modalHeight = Number.isFinite(options.modalHeight)
    ? Math.max(0, options.modalHeight)
    : 0;
  const modalTop = Math.max(0, options.modalTop || 0);
  const safeTop = Math.max(0, options.safeAreaTop || 0);
  const keyboardHeight = Math.max(0, options.keyboardHeight || 0);
  const ratio = Number.isFinite(options.maxHeightRatio)
    ? Math.min(1, Math.max(0.1, options.maxHeightRatio))
    : 0.9;

  const keyboardVisible = keyboardHeight > 0;
  const keyboardTop = resolveKeyboardTopY({
    modalHeight,
    keyboardHeight,
    keyboardScreenY: options.keyboardScreenY,
  });
  const bottomReserve = keyboardVisible
    ? computeKeyboardOverlap({ modalHeight, modalTop, keyboardTop })
    : 0;
  const windowAlreadyResized = keyboardVisible && bottomReserve <= 1;

  const availableViewport = Math.max(0, keyboardTop - safeTop - modalTop);
  const ratioCap = modalHeight * ratio;
  let sheetMaxHeight = Math.min(ratioCap, availableViewport);
  if (sheetMaxHeight < minSheet) {
    sheetMaxHeight = Math.min(minSheet, availableViewport || minSheet);
  }

  return {
    modalHeight,
    keyboardTop,
    availableViewport,
    sheetMaxHeight,
    bottomReserve,
    keyboardVisible,
    windowAlreadyResized,
  };
}

/** Scroll Y that reveals a field without jumping past it. */
export function focusedFieldScrollY(options: {
  fieldY: number;
  topMargin?: number;
}): number {
  const margin = options.topMargin ?? 24;
  const fieldY = Number.isFinite(options.fieldY) ? options.fieldY : 0;
  return Math.max(0, fieldY - margin);
}

export function shouldDismissKeyboardBeforeSheetClose(
  keyboardVisible: boolean,
): boolean {
  return keyboardVisible;
}
