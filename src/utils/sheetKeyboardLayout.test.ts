import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeKeyboardOverlap,
  computeSheetKeyboardViewport,
  focusedFieldScrollY,
  resolveKeyboardTopY,
  shouldDismissKeyboardBeforeSheetClose,
} from './sheetKeyboardLayout';

describe('sheetKeyboardLayout', () => {
  it('uses zero bottom reserve when the modal already resized around the keyboard', () => {
    // Window height already excludes the keyboard; screenY sits at the bottom.
    const viewport = computeSheetKeyboardViewport({
      modalHeight: 500,
      safeAreaTop: 40,
      keyboardHeight: 300,
      keyboardScreenY: 500,
      maxHeightRatio: 0.9,
    });
    assert.equal(viewport.windowAlreadyResized, true);
    assert.equal(viewport.bottomReserve, 0);
    assert.equal(viewport.sheetMaxHeight, Math.min(500 * 0.9, 500 - 40));
    assert.ok(viewport.sheetMaxHeight <= viewport.availableViewport);
  });

  it('reserves only keyboard overlap when the modal did not resize', () => {
    const viewport = computeSheetKeyboardViewport({
      modalHeight: 800,
      safeAreaTop: 40,
      keyboardHeight: 300,
      keyboardScreenY: 500,
      maxHeightRatio: 0.9,
    });
    assert.equal(viewport.windowAlreadyResized, false);
    assert.equal(viewport.bottomReserve, 300);
    assert.equal(viewport.availableViewport, 460);
    assert.equal(viewport.sheetMaxHeight, 460);
    assert.equal(
      computeKeyboardOverlap({
        modalHeight: 800,
        keyboardTop: 500,
      }),
      300,
    );
  });

  it('restores the ratio-capped sheet when the keyboard is hidden', () => {
    const viewport = computeSheetKeyboardViewport({
      modalHeight: 800,
      safeAreaTop: 40,
      keyboardHeight: 0,
      keyboardScreenY: null,
      maxHeightRatio: 0.85,
    });
    assert.equal(viewport.keyboardVisible, false);
    assert.equal(viewport.bottomReserve, 0);
    assert.equal(viewport.sheetMaxHeight, 800 * 0.85);
  });

  it('keeps the sheet under the top safe area for a tall keyboard', () => {
    const viewport = computeSheetKeyboardViewport({
      modalHeight: 700,
      safeAreaTop: 48,
      keyboardHeight: 400,
      keyboardScreenY: 300,
      maxHeightRatio: 0.9,
    });
    assert.equal(viewport.availableViewport, 252);
    assert.ok(viewport.sheetMaxHeight <= 252);
    assert.equal(resolveKeyboardTopY({
      modalHeight: 700,
      keyboardHeight: 400,
      keyboardScreenY: 300,
    }), 300);
  });

  it('does not apply duplicate offsets (overlap never exceeds keyboard height)', () => {
    const viewport = computeSheetKeyboardViewport({
      modalHeight: 800,
      safeAreaTop: 24,
      keyboardHeight: 280,
      keyboardScreenY: 520,
      maxHeightRatio: 0.9,
    });
    assert.ok(viewport.bottomReserve <= 280);
    assert.ok(
      viewport.sheetMaxHeight + viewport.bottomReserve <= 800 + 1e-6,
    );
  });

  it('scrolls only enough to reveal the focused field', () => {
    assert.equal(focusedFieldScrollY({ fieldY: 360 }), 336);
    assert.equal(focusedFieldScrollY({ fieldY: 10 }), 0);
  });

  it('dismisses the keyboard before closing the sheet', () => {
    assert.equal(shouldDismissKeyboardBeforeSheetClose(true), true);
    assert.equal(shouldDismissKeyboardBeforeSheetClose(false), false);
  });
});
