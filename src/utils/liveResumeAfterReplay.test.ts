import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { shouldReconnectSocketAfterLiveResume } from './liveResumeAfterReplay';

describe('liveResumeAfterReplay', () => {
  it('keeps a healthy socket after Replay exit', () => {
    assert.equal(shouldReconnectSocketAfterLiveResume('connected'), false);
  });

  it('reconnects when the socket dropped during long Replay', () => {
    assert.equal(shouldReconnectSocketAfterLiveResume('disconnected'), true);
    assert.equal(shouldReconnectSocketAfterLiveResume(null), true);
  });
});
