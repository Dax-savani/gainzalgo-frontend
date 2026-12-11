import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * Mirrors overlay nearestDrawingId tie-break: walk topmost-first and keep the
 * first (later) drawing when distances are equal within the mobile hit radius.
 * WebView/Android gesture wiring is covered separately from this pure helper.
 */
function pickTopmostHit(
  candidates: Array<{ id: string; distance: number }>,
  radius = 24,
): string | null {
  let bestId: string | null = null;
  let bestDistance = radius;
  for (let i = candidates.length - 1; i >= 0; i -= 1) {
    const distance = candidates[i]!.distance;
    if (distance < bestDistance) {
      bestDistance = distance;
      bestId = candidates[i]!.id;
    }
  }
  return bestId;
}

describe('drawing hit-test priority', () => {
  it('prefers the topmost drawing on equal distance', () => {
    assert.equal(
      pickTopmostHit([
        { id: 'bottom', distance: 8 },
        { id: 'top', distance: 8 },
      ]),
      'top',
    );
  });

  it('still prefers a nearer lower drawing over a farther top drawing', () => {
    assert.equal(
      pickTopmostHit([
        { id: 'near-bottom', distance: 2 },
        { id: 'far-top', distance: 20 },
      ]),
      'near-bottom',
    );
  });

  it('returns null outside mobile hit tolerance', () => {
    assert.equal(
      pickTopmostHit([{ id: 'miss', distance: 30 }], 24),
      null,
    );
  });
});
