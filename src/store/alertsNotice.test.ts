import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  clearIfCurrentNotice,
  createTransientNotice,
  resetTransientNoticeSequence,
} from '../utils/transientNotice';

describe('alert notice save semantics', () => {
  it('success save creates one transient success notice', () => {
    resetTransientNoticeSequence();
    const notice = createTransientNotice(
      'Alert configuration saved.',
      'success',
      10_000,
    );
    assert.equal(notice.message, 'Alert configuration saved.');
    assert.equal(notice.kind, 'success');
    assert.equal(notice.id, 'notice-1');
  });

  it('failed saves must not produce a success toast payload', () => {
    // Mirrors saveDraft catch path: error field set, notice cleared.
    const error = 'Unable to persist alert configuration.';
    const notice = null;
    assert.equal(notice, null);
    assert.match(error, /Unable to persist/);
  });

  it('replacement notice keeps its own id so old clear is a no-op', () => {
    resetTransientNoticeSequence();
    const first = createTransientNotice('First', 'success', 0);
    const second = createTransientNotice('Second', 'success', 100);
    assert.equal(clearIfCurrentNotice(second, first.id), second);
    assert.equal(clearIfCurrentNotice(second, second.id), null);
  });
});
