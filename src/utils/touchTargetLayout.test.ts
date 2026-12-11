import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  adjacentHorizontalTouchOverlap,
  ensureMinTouchSize,
  hitSlopToReachMinTouch,
  MIN_TOUCH_TARGET_DP,
  verticalHitSlopToReachMinTouch,
} from './touchTargetLayout';

describe('touchTargetLayout', () => {
  it('keeps the 48dp Android floor for compact visuals', () => {
    assert.equal(MIN_TOUCH_TARGET_DP, 48);
    // Audited compact chrome: DrawingStyleToolbar / chips (36), segmented (32),
    // Replay speed/interval rows (34).
    assert.equal(ensureMinTouchSize(32), 48);
    assert.equal(ensureMinTouchSize(34), 48);
    assert.equal(ensureMinTouchSize(36), 48);
    assert.equal(ensureMinTouchSize(48), 48);
    assert.equal(ensureMinTouchSize(52), 52);
  });

  it('derives hitSlop that expands 36dp visuals to 48dp', () => {
    assert.deepEqual(hitSlopToReachMinTouch(36), {
      top: 6,
      bottom: 6,
      left: 6,
      right: 6,
    });
    assert.deepEqual(hitSlopToReachMinTouch(48), {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
    });
  });

  it('uses vertical-only hitSlop for packed DrawingStyleToolbar rows (gap 4)', () => {
    const slop = verticalHitSlopToReachMinTouch(36);
    assert.deepEqual(slop, { top: 6, bottom: 6, left: 0, right: 0 });
    assert.equal(
      adjacentHorizontalTouchOverlap({
        gap: 4,
        hitSlopLeft: slop.left,
        hitSlopRight: slop.right,
      }),
      false,
    );
  });

  it('detects that symmetric 6dp hitSlop would overlap neighbors at gap 4', () => {
    const symmetric = hitSlopToReachMinTouch(36);
    assert.equal(
      adjacentHorizontalTouchOverlap({
        gap: 4,
        hitSlopLeft: symmetric.left,
        hitSlopRight: symmetric.right,
      }),
      true,
    );
  });

  it('documents Replay / Indicator packed 48dp buttons with zero horizontal slop', () => {
    assert.equal(
      adjacentHorizontalTouchOverlap({
        gap: 4,
        hitSlopLeft: 0,
        hitSlopRight: 0,
      }),
      false,
    );
  });
});
