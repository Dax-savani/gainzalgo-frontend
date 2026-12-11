import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ALERTS_MIN_BODY_HEIGHT_PX,
  alertsFocusedFieldScrollY,
  computeAlertsSheetViewport,
  shouldDismissAlertsKeyboardFirst,
} from './alertsKeyboardLayout';

describe('alertsKeyboardLayout', () => {
  it('does not subtract full keyboard height when the modal already resized', () => {
    const viewport = computeAlertsSheetViewport({
      windowHeight: 500,
      modalHeight: 500,
      safeAreaTop: 40,
      safeAreaBottom: 0,
      keyboardHeight: 300,
      keyboardScreenY: 500,
      maxHeightRatio: 0.9,
      sheetFrameChrome: 80,
      pinnedContentChrome: 100,
    });
    assert.equal(viewport.bottomReserve, 0);
    assert.ok(viewport.bodyMaxHeight >= ALERTS_MIN_BODY_HEIGHT_PX);
  });

  it('caps Alerts between safe area and keyboard when the modal did not resize', () => {
    const viewport = computeAlertsSheetViewport({
      windowHeight: 800,
      modalHeight: 800,
      safeAreaTop: 40,
      safeAreaBottom: 24,
      keyboardHeight: 320,
      keyboardScreenY: 480,
      maxHeightRatio: 0.85,
      sheetFrameChrome: 80,
      pinnedContentChrome: 120,
    });
    assert.equal(viewport.availableViewport, 440);
    assert.equal(viewport.sheetMaxHeight, 440);
    assert.equal(viewport.bottomReserve, 320);
    assert.equal(viewport.bodyMaxHeight, 440 - 80 - 120);
  });

  it('scroll helpers and Back policy stay stable', () => {
    assert.equal(
      alertsFocusedFieldScrollY({ fieldY: 200, bodyHeight: 180 }),
      176,
    );
    assert.equal(shouldDismissAlertsKeyboardFirst(true), true);
    assert.equal(shouldDismissAlertsKeyboardFirst(false), false);
  });
});
