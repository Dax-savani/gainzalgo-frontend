import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  canStartSheetDismiss,
  clampSheetDragOffset,
  isSheetHandleTap,
  sheetBackdropOpacityForDrag,
  sheetDismissCloseAllowed,
  shouldDismissSheetDrag,
  sheetChromeNeedsOpaqueHitFill,
  shouldAnimateSheetDismiss,
  shouldRunExternalHideAnimation,
  shouldSheetDragActivate,
} from './bottomSheetDismiss';

describe('bottomSheetDismiss', () => {
  it('clamps upward and non-finite drag offsets', () => {
    assert.equal(clampSheetDragOffset(-20), 0);
    assert.equal(clampSheetDragOffset(Number.NaN), 0);
    assert.equal(clampSheetDragOffset(40), 40);
  });

  it('scales backdrop opacity with drag progress', () => {
    assert.equal(sheetBackdropOpacityForDrag(0, 400), 1);
    assert.equal(sheetBackdropOpacityForDrag(200, 400), 0.5);
    assert.equal(sheetBackdropOpacityForDrag(400, 400), 0);
    assert.equal(sheetBackdropOpacityForDrag(800, 400), 0);
  });

  it('dismisses on distance or fast downward velocity', () => {
    assert.equal(shouldDismissSheetDrag({ dy: 130, vy: 0 }), true);
    assert.equal(shouldDismissSheetDrag({ dy: 20, vy: 1.5 }), true);
    assert.equal(shouldDismissSheetDrag({ dy: 40, vy: 0.2 }), false);
  });

  it('activates content drag only at scroll top when pulling down', () => {
    assert.equal(
      shouldSheetDragActivate({
        dy: 12,
        dx: 2,
        scrollOffset: 0,
        fromDragChrome: false,
      }),
      true,
    );
    assert.equal(
      shouldSheetDragActivate({
        dy: 12,
        dx: 2,
        scrollOffset: 40,
        fromDragChrome: false,
      }),
      false,
    );
    assert.equal(
      shouldSheetDragActivate({
        dy: 12,
        dx: 2,
        scrollOffset: 40,
        fromDragChrome: true,
      }),
      true,
    );
    assert.equal(
      shouldSheetDragActivate({
        dy: -12,
        dx: 0,
        scrollOffset: 0,
        fromDragChrome: false,
      }),
      false,
    );
  });

  it('detects handle taps and guards dismiss lifecycle phases', () => {
    assert.equal(isSheetHandleTap({ dy: 2, dx: 1 }), true);
    assert.equal(isSheetHandleTap({ dy: 30, dx: 0 }), false);
    assert.equal(canStartSheetDismiss('idle'), true);
    assert.equal(canStartSheetDismiss('dismissing'), false);
    assert.equal(sheetDismissCloseAllowed('dragging'), true);
    assert.equal(sheetDismissCloseAllowed('dismissing'), false);
    assert.equal(sheetDismissCloseAllowed('hidden'), false);
  });

  it('skips a second hide animation after self-dismiss notifies onClose', () => {
    assert.equal(
      shouldRunExternalHideAnimation({
        becameHidden: true,
        phase: 'idle',
        alreadyNotifiedClose: true,
      }),
      false,
    );
    assert.equal(
      shouldRunExternalHideAnimation({
        becameHidden: true,
        phase: 'hidden',
        alreadyNotifiedClose: false,
      }),
      false,
    );
    assert.equal(
      shouldRunExternalHideAnimation({
        becameHidden: true,
        phase: 'idle',
        alreadyNotifiedClose: false,
      }),
      true,
    );
  });

  it('gates animated dismiss when canDismiss returns false', () => {
    assert.equal(shouldAnimateSheetDismiss(undefined), true);
    assert.equal(shouldAnimateSheetDismiss(() => true), true);
    assert.equal(shouldAnimateSheetDismiss(() => false), false);
  });

  it('requires an opaque header hit fill when there is no solid handle', () => {
    assert.equal(
      sheetChromeNeedsOpaqueHitFill({ showHandle: false, hasTitleRow: true }),
      true,
    );
    assert.equal(
      sheetChromeNeedsOpaqueHitFill({ showHandle: true, hasTitleRow: true }),
      true,
    );
  });
});
