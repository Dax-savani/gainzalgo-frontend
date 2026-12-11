import type { AlertsConfig, DestinationRecord } from '../types/alerts';
import {
  destinationIdsRemovedBySave,
  draftOnlyDestinationIds,
  resolvePostSaveDraftState,
  shouldDeleteDestinationSecretImmediately,
} from './alertDestinationSecrets';
import { maskDestinationUrl } from './alertValidation';

export interface AlertsSecretStore {
  save(destinationId: string, url: string): Promise<string>;
  read(destinationId: string): Promise<string | null>;
  remove(destinationId: string): Promise<void>;
}

export interface AlertsPublicStore {
  save(state: {
    version: 1;
    saved: AlertsConfig;
    lastEvaluated: Record<string, number>;
    recentEventIds: string[];
  }): Promise<void>;
}

function cloneConfig(config: AlertsConfig): AlertsConfig {
  return JSON.parse(JSON.stringify(config)) as AlertsConfig;
}

function configsEqual(a: AlertsConfig, b: AlertsConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Store-level destination remove: never delete a SecureStore secret still
 * referenced by the saved configuration.
 */
export async function commitRemoveDestination(options: {
  destinationId: string;
  saved: AlertsConfig;
  draft: AlertsConfig;
  secrets: AlertsSecretStore;
}): Promise<AlertsConfig> {
  const savedIds = options.saved.destinations.map((item) => item.id);
  if (
    shouldDeleteDestinationSecretImmediately({
      destinationId: options.destinationId,
      savedDestinationIds: savedIds,
    })
  ) {
    await options.secrets.remove(options.destinationId);
  }

  const draft = cloneConfig(options.draft);
  draft.destinations = draft.destinations.filter(
    (item) => item.id !== options.destinationId,
  );
  const { [options.destinationId]: _removed, ...rest } = draft.secretKeys;
  draft.secretKeys = rest;
  if (draft.rules[0]) {
    const hasDiscord = draft.destinations.some((item) => item.kind === 'discord');
    const hasWebhook = draft.destinations.some((item) => item.kind === 'webhook');
    draft.rules[0] = {
      ...draft.rules[0],
      channels: {
        ...draft.rules[0].channels,
        discord: hasDiscord ? draft.rules[0].channels.discord : false,
        webhook: hasWebhook ? draft.rules[0].channels.webhook : false,
      },
    };
  }
  return draft;
}

/**
 * Store-level discard: restore saved config and delete only draft-only secrets.
 */
export async function commitDiscardDraft(options: {
  saved: AlertsConfig;
  draft: AlertsConfig;
  secrets: AlertsSecretStore;
}): Promise<AlertsConfig> {
  const draftIds = options.draft.destinations.map((item) => item.id);
  const savedIds = options.saved.destinations.map((item) => item.id);
  const orphanIds = draftOnlyDestinationIds(draftIds, savedIds);
  await Promise.all(orphanIds.map((id) => options.secrets.remove(id)));
  return cloneConfig(options.saved);
}

/**
 * Store-level save with revision race handling and deferred secret cleanup.
 * On public-state failure, secrets are left untouched and saved is unchanged.
 */
export async function commitSaveDraft(options: {
  revisionAtStart: number;
  previousSaved: AlertsConfig;
  draftToPersist: AlertsConfig;
  lastEvaluated: Record<string, number>;
  recentEventIds: string[];
  publicStore: AlertsPublicStore;
  secrets: AlertsSecretStore;
  /** Read after awaits so concurrent edits are not missed. */
  getCurrentRevision: () => number;
  getCurrentDraft: () => AlertsConfig;
}): Promise<{
  ok: boolean;
  saved: AlertsConfig;
  draft: AlertsConfig;
  dirty: boolean;
  message: string;
}> {
  try {
    await options.publicStore.save({
      version: 1,
      saved: options.draftToPersist,
      lastEvaluated: options.lastEvaluated,
      recentEventIds: options.recentEventIds,
    });
  } catch {
    const currentDraft = options.getCurrentDraft();
    return {
      ok: false,
      saved: options.previousSaved,
      draft: currentDraft,
      dirty: !configsEqual(options.previousSaved, currentDraft),
      message: 'Unable to persist alert configuration.',
    };
  }

  const removedIds = destinationIdsRemovedBySave(
    options.previousSaved.destinations.map((item) => item.id),
    options.draftToPersist.destinations.map((item) => item.id),
  );
  await Promise.all(removedIds.map((id) => options.secrets.remove(id)));

  const postSave = resolvePostSaveDraftState({
    revisionAtStart: options.revisionAtStart,
    currentRevision: options.getCurrentRevision(),
    persisted: cloneConfig(options.draftToPersist),
    currentDraft: options.getCurrentDraft(),
    configsEqual,
  });

  return {
    ok: true,
    saved: cloneConfig(options.draftToPersist),
    draft: postSave.draft,
    dirty: postSave.dirty,
    message: 'Alert configuration saved.',
  };
}

/** Replace a same-kind draft destination without destroying a saved secret. */
export async function commitAddDestination(options: {
  kind: DestinationRecord['kind'];
  url: string;
  id: string;
  saved: AlertsConfig;
  draft: AlertsConfig;
  secrets: AlertsSecretStore;
}): Promise<{ ok: boolean; draft: AlertsConfig; message: string }> {
  try {
    const secretKey = await options.secrets.save(options.id, options.url);
    const draft = cloneConfig(options.draft);
    const savedIds = options.saved.destinations.map((item) => item.id);
    const previousOfKind = draft.destinations.find(
      (item) => item.kind === options.kind,
    );
    const record: DestinationRecord = {
      id: options.id,
      kind: options.kind,
      label: maskDestinationUrl(options.url),
      createdAt: Date.now(),
    };
    draft.destinations = [
      ...draft.destinations.filter((item) => item.kind !== options.kind),
      record,
    ];
    const nextSecretKeys = { ...draft.secretKeys, [options.id]: secretKey };
    if (
      previousOfKind &&
      shouldDeleteDestinationSecretImmediately({
        destinationId: previousOfKind.id,
        savedDestinationIds: savedIds,
      })
    ) {
      await options.secrets.remove(previousOfKind.id);
      delete nextSecretKeys[previousOfKind.id];
    }
    draft.secretKeys = nextSecretKeys;
    return {
      ok: true,
      draft,
      message: 'Destination added to draft. Save to activate.',
    };
  } catch {
    return {
      ok: false,
      draft: options.draft,
      message: 'Unable to store destination secret securely.',
    };
  }
}
