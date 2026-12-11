import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  clearIfCurrentNotice,
  createTransientNotice,
  isTransientNoticeExpired,
  resetTransientNoticeSequence,
  scheduleTransientNoticeDismissal,
  TRANSIENT_NOTICE_DURATION_MS,
} from './transientNotice';

describe('transientNotice lifecycle', () => {
  it('creates a success notice with a 5000ms expiry', () => {
    resetTransientNoticeSequence();
    const now = 1_000_000;
    const notice = createTransientNotice(
      'Alert configuration saved.',
      'success',
      now,
    );
    assert.equal(notice.message, 'Alert configuration saved.');
    assert.equal(notice.kind, 'success');
    assert.equal(notice.expiresAt, now + TRANSIENT_NOTICE_DURATION_MS);
    assert.equal(isTransientNoticeExpired(notice, now + 4_999), false);
    assert.equal(isTransientNoticeExpired(notice, now + 5_000), true);
  });

  it('dismisses after 5000ms via scheduled timer and clears state', () => {
    resetTransientNoticeSequence();
    const timers = createFakeTimers();
    let current = createTransientNotice('Alert configuration saved.', 'success', 0);
    const cancel = scheduleTransientNoticeDismissal(
      current,
      (id) => {
        current = clearIfCurrentNotice(current, id);
      },
      timers,
      0,
    );

    timers.advance(4_999);
    assert.ok(current);
    assert.equal(current.message, 'Alert configuration saved.');

    timers.advance(1);
    assert.equal(current, null);
    cancel();
  });

  it('does not let an old timer dismiss a newer notice', () => {
    resetTransientNoticeSequence();
    const timers = createFakeTimers();
    let current = createTransientNotice('First save', 'success', 0);
    const firstId = current.id;
    const cancelFirst = scheduleTransientNoticeDismissal(
      current,
      (id) => {
        current = clearIfCurrentNotice(current, id);
      },
      timers,
      0,
    );

    // Genuine second save: cancel prior timer, replace notice, reschedule.
    cancelFirst();
    current = createTransientNotice('Second save', 'success', 0);
    const cancelSecond = scheduleTransientNoticeDismissal(
      current,
      (id) => {
        current = clearIfCurrentNotice(current, id);
      },
      timers,
      0,
    );

    // Stale clear for the first id must not wipe the replacement.
    current = clearIfCurrentNotice(current, firstId);
    assert.ok(current);
    assert.equal(current.message, 'Second save');

    timers.advance(4_999);
    assert.ok(current);
    assert.equal(current.message, 'Second save');

    timers.advance(1);
    assert.equal(current, null);
    cancelSecond();
  });

  it('cancel cleans up so remounts cannot resurrect expired notices', () => {
    resetTransientNoticeSequence();
    const timers = createFakeTimers();
    let current = createTransientNotice('Saved', 'success', 0);
    const cancel = scheduleTransientNoticeDismissal(
      current,
      (id) => {
        current = clearIfCurrentNotice(current, id);
      },
      timers,
      0,
    );
    cancel();
    current = null; // dismissed / remounted with cleared state
    timers.advance(10_000);
    assert.equal(current, null);
    assert.equal(timers.pendingCount(), 0);
  });

  it('live market ticks do not extend duration when schedule is unchanged', () => {
    resetTransientNoticeSequence();
    const timers = createFakeTimers();
    let current = createTransientNotice('Saved', 'success', 0);
    const cancel = scheduleTransientNoticeDismissal(
      current,
      (id) => {
        current = clearIfCurrentNotice(current, id);
      },
      timers,
      0,
    );

    // Simulate unrelated re-renders / market updates that do NOT reschedule.
    for (let i = 0; i < 20; i += 1) {
      assert.ok(current);
    }

    timers.advance(5_000);
    assert.equal(current, null);
    cancel();
  });
});

function createFakeTimers() {
  type Entry = { id: number; due: number; handler: () => void };
  let now = 0;
  let nextId = 1;
  const entries: Entry[] = [];

  return {
    setTimeout(handler: () => void, ms: number) {
      const id = nextId;
      nextId += 1;
      entries.push({ id, due: now + ms, handler });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimeout(handle: ReturnType<typeof setTimeout>) {
      const id = handle as unknown as number;
      const index = entries.findIndex((entry) => entry.id === id);
      if (index >= 0) {
        entries.splice(index, 1);
      }
    },
    advance(ms: number) {
      now += ms;
      const due = entries
        .filter((entry) => entry.due <= now)
        .sort((a, b) => a.due - b.due);
      for (const entry of due) {
        const index = entries.findIndex((item) => item.id === entry.id);
        if (index >= 0) {
          entries.splice(index, 1);
          entry.handler();
        }
      }
    },
    pendingCount() {
      return entries.length;
    },
  };
}
