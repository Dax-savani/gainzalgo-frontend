import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  createDefaultAlertRule,
  createEmptyAlertsConfig,
  type AlertsConfig,
} from '../types/alerts';
import {
  commitAddDestination,
  commitDiscardDraft,
  commitRemoveDestination,
  commitSaveDraft,
  type AlertsPublicStore,
  type AlertsSecretStore,
} from './alertsStoreIntegrity';

function memorySecrets(): AlertsSecretStore & {
  map: Map<string, string>;
  deletes: string[];
} {
  const map = new Map<string, string>();
  const deletes: string[] = [];
  return {
    map,
    deletes,
    async save(id, url) {
      map.set(id, url);
      return `key:${id}`;
    },
    async read(id) {
      return map.get(id) ?? null;
    },
    async remove(id) {
      deletes.push(id);
      map.delete(id);
    },
  };
}

function memoryPublic(): AlertsPublicStore & {
  saved: AlertsConfig | null;
  failNext: boolean;
} {
  return {
    saved: null,
    failNext: false,
    async save(state) {
      if (this.failNext) {
        this.failNext = false;
        throw new Error('async-storage-write-failed');
      }
      this.saved = JSON.parse(JSON.stringify(state.saved)) as AlertsConfig;
    },
  };
}

function withSavedWebhook(id = 'dest-webhook-saved'): AlertsConfig {
  const config = createEmptyAlertsConfig('15m');
  config.rules = [createDefaultAlertRule('15m')];
  config.rules[0].channels.webhook = true;
  config.destinations = [
    {
      id,
      kind: 'webhook',
      label: 'https://example.com/••••',
      createdAt: 1,
    },
  ];
  config.secretKeys = { [id]: `key:${id}` };
  return config;
}

describe('alertsStoreIntegrity', () => {
  it('removing a saved destination from draft preserves its SecureStore secret', async () => {
    const secrets = memorySecrets();
    await secrets.save('dest-webhook-saved', 'https://hooks.example/saved');
    const saved = withSavedWebhook();
    const draft = JSON.parse(JSON.stringify(saved)) as AlertsConfig;

    const nextDraft = await commitRemoveDestination({
      destinationId: 'dest-webhook-saved',
      saved,
      draft,
      secrets,
    });

    assert.equal(nextDraft.destinations.length, 0);
    assert.equal(await secrets.read('dest-webhook-saved'), 'https://hooks.example/saved');
    assert.deepEqual(secrets.deletes, []);
  });

  it('discard restores saved destinations and deletes only draft-only secrets', async () => {
    const secrets = memorySecrets();
    await secrets.save('dest-webhook-saved', 'https://hooks.example/saved');
    await secrets.save('dest-webhook-draft', 'https://hooks.example/draft');
    const saved = withSavedWebhook();
    const draft = JSON.parse(JSON.stringify(saved)) as AlertsConfig;
    draft.destinations = [
      {
        id: 'dest-webhook-draft',
        kind: 'webhook',
        label: 'draft',
        createdAt: 2,
      },
    ];
    draft.secretKeys = { 'dest-webhook-draft': 'key:dest-webhook-draft' };

    const restored = await commitDiscardDraft({ saved, draft, secrets });

    assert.equal(restored.destinations[0]?.id, 'dest-webhook-saved');
    assert.equal(await secrets.read('dest-webhook-saved'), 'https://hooks.example/saved');
    assert.equal(await secrets.read('dest-webhook-draft'), null);
    assert.deepEqual(secrets.deletes, ['dest-webhook-draft']);
  });

  it('failed Save leaves previous saved config and secrets intact', async () => {
    const secrets = memorySecrets();
    await secrets.save('dest-webhook-saved', 'https://hooks.example/saved');
    const publicStore = memoryPublic();
    publicStore.failNext = true;
    const saved = withSavedWebhook();
    const draft = JSON.parse(JSON.stringify(saved)) as AlertsConfig;
    draft.destinations = [];
    draft.secretKeys = {};

    const result = await commitSaveDraft({
      revisionAtStart: 1,
      previousSaved: saved,
      draftToPersist: draft,
      lastEvaluated: {},
      recentEventIds: [],
      publicStore,
      secrets,
      getCurrentRevision: () => 1,
      getCurrentDraft: () => draft,
    });

    assert.equal(result.ok, false);
    assert.equal(result.saved.destinations[0]?.id, 'dest-webhook-saved');
    assert.equal(await secrets.read('dest-webhook-saved'), 'https://hooks.example/saved');
    assert.deepEqual(secrets.deletes, []);
  });

  it('successful Save deletes only secrets removed from the committed config', async () => {
    const secrets = memorySecrets();
    await secrets.save('dest-webhook-saved', 'https://hooks.example/saved');
    await secrets.save('dest-webhook-new', 'https://hooks.example/new');
    const publicStore = memoryPublic();
    const saved = withSavedWebhook();
    const draft = JSON.parse(JSON.stringify(saved)) as AlertsConfig;
    draft.destinations = [
      {
        id: 'dest-webhook-new',
        kind: 'webhook',
        label: 'new',
        createdAt: 3,
      },
    ];
    draft.secretKeys = { 'dest-webhook-new': 'key:dest-webhook-new' };

    const result = await commitSaveDraft({
      revisionAtStart: 4,
      previousSaved: saved,
      draftToPersist: draft,
      lastEvaluated: {},
      recentEventIds: [],
      publicStore,
      secrets,
      getCurrentRevision: () => 4,
      getCurrentDraft: () => draft,
    });

    assert.equal(result.ok, true);
    assert.equal(result.saved.destinations[0]?.id, 'dest-webhook-new');
    assert.equal(await secrets.read('dest-webhook-new'), 'https://hooks.example/new');
    assert.equal(await secrets.read('dest-webhook-saved'), null);
    assert.deepEqual(secrets.deletes, ['dest-webhook-saved']);
  });

  it('keeps newer draft edits when Save completes after concurrent mutation', async () => {
    const secrets = memorySecrets();
    const publicStore = memoryPublic();
    const saved = createEmptyAlertsConfig('15m');
    const draftToPersist = createEmptyAlertsConfig('15m');
    draftToPersist.rules = [createDefaultAlertRule('15m')];
    const currentDraft = createEmptyAlertsConfig('1h');
    currentDraft.rules = [createDefaultAlertRule('1h')];

    const result = await commitSaveDraft({
      revisionAtStart: 2,
      previousSaved: saved,
      draftToPersist,
      lastEvaluated: {},
      recentEventIds: [],
      publicStore,
      secrets,
      getCurrentRevision: () => 9,
      getCurrentDraft: () => currentDraft,
    });

    assert.equal(result.ok, true);
    assert.equal(result.dirty, true);
    assert.equal(result.draft.rules[0]?.timeframe, '1h');
    assert.equal(result.saved.rules[0]?.timeframe, '15m');
  });

  it('replacing a saved webhook in draft keeps the original secret until Save', async () => {
    const secrets = memorySecrets();
    await secrets.save('dest-webhook-saved', 'https://hooks.example/saved');
    const saved = withSavedWebhook();
    const draft = JSON.parse(JSON.stringify(saved)) as AlertsConfig;

    const added = await commitAddDestination({
      kind: 'webhook',
      url: 'https://hooks.example/replacement',
      id: 'dest-webhook-replacement',
      saved,
      draft,
      secrets,
    });

    assert.equal(added.ok, true);
    assert.equal(added.draft.destinations[0]?.id, 'dest-webhook-replacement');
    assert.equal(await secrets.read('dest-webhook-saved'), 'https://hooks.example/saved');
    assert.equal(
      await secrets.read('dest-webhook-replacement'),
      'https://hooks.example/replacement',
    );
    assert.deepEqual(secrets.deletes, []);
  });
});
