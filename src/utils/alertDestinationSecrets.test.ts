import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  destinationIdsRemovedBySave,
  draftOnlyDestinationIds,
  resolvePostSaveDraftState,
  shouldDeleteDestinationSecretImmediately,
} from './alertDestinationSecrets';

describe('alertDestinationSecrets', () => {
  it('defers SecureStore delete when the saved config still references the id', () => {
    assert.equal(
      shouldDeleteDestinationSecretImmediately({
        destinationId: 'dest-discord-1',
        savedDestinationIds: ['dest-discord-1'],
      }),
      false,
    );
  });

  it('allows immediate delete for draft-only destinations', () => {
    assert.equal(
      shouldDeleteDestinationSecretImmediately({
        destinationId: 'dest-discord-new',
        savedDestinationIds: ['dest-discord-1'],
      }),
      true,
    );
  });

  it('lists secrets to remove only after a successful Save drops them', () => {
    assert.deepEqual(
      destinationIdsRemovedBySave(
        ['dest-discord-1', 'dest-webhook-1'],
        ['dest-discord-1'],
      ),
      ['dest-webhook-1'],
    );
  });

  it('identifies draft-only destinations for Discard cleanup', () => {
    assert.deepEqual(
      draftOnlyDestinationIds(
        ['dest-discord-1', 'dest-discord-draft'],
        ['dest-discord-1'],
      ),
      ['dest-discord-draft'],
    );
  });

  it('keeps newer draft edits when Save finishes after concurrent mutation', () => {
    const persisted = { destinations: ['saved-a'] };
    const currentDraft = { destinations: ['saved-a', 'draft-b'] };
    const result = resolvePostSaveDraftState({
      revisionAtStart: 3,
      currentRevision: 5,
      persisted,
      currentDraft,
      configsEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    });
    assert.deepEqual(result.draft, currentDraft);
    assert.equal(result.dirty, true);
  });

  it('replaces draft with persisted snapshot when revision is unchanged', () => {
    const persisted = { destinations: ['saved-a'] };
    const result = resolvePostSaveDraftState({
      revisionAtStart: 2,
      currentRevision: 2,
      persisted,
      currentDraft: { destinations: ['stale'] },
      configsEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    });
    assert.deepEqual(result.draft, persisted);
    assert.equal(result.dirty, false);
  });
});
