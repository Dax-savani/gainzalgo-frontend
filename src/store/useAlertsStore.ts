import { create } from 'zustand';

import { DEFAULT_TIMEFRAME } from '../constants/market';
import {
  createDefaultAlertRule,
  createEmptyAlertsConfig,
  toAlertTimeframe,
  type AlertEventRecord,
  type AlertRule,
  type AlertsConfig,
  type AlertsTabId,
  type DestinationKind,
  type EmailDestinationConfig,
} from '../types/alerts';
import type { ChartTimeframe } from '../types/chart';
import { DEMO_STRATEGY_ID, type AlertSignalFilter } from '../types/signals';
import {
  deleteDestinationSecret,
  loadAlertsPublicState,
  saveAlertsPublicState,
  saveDestinationSecret,
} from '../services/alerts/alertPersistence';
import { validateAlertDraftForSave } from '../utils/alertPresentation';
import { draftOnlyDestinationIds } from '../utils/alertDestinationSecrets';
import {
  commitAddDestination,
  commitRemoveDestination,
  commitSaveDraft,
} from '../utils/alertsStoreIntegrity';
import {
  mergeRemoteEmailStatus,
  shouldApplyRemoteEmailStatus,
} from '../utils/emailDraftMerge';
import {
  clearIfCurrentNotice,
  createTransientNotice,
  type TransientNotice,
  type TransientNoticeKind,
} from '../utils/transientNotice';

function cloneConfig(config: AlertsConfig): AlertsConfig {
  return JSON.parse(JSON.stringify(config)) as AlertsConfig;
}

function configsEqual(a: AlertsConfig, b: AlertsConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

interface AlertsStore {
  hydrated: boolean;
  panelOpen: boolean;
  activeTab: AlertsTabId;
  saved: AlertsConfig;
  draft: AlertsConfig;
  dirty: boolean;
  saving: boolean;
  error: string | null;
  discardOpen: boolean;
  closeConfirmOpen: boolean;
  recentEvents: AlertEventRecord[];
  lastEvaluated: Record<string, number>;
  recentEventIds: string[];
  /** Transient toast payload — never persisted across restarts. */
  notice: TransientNotice | null;
  /** True while the user is editing the Destinations email field. */
  emailEditActive: boolean;
  /** Bumped on every draft mutation — used to avoid stale Save overwrites. */
  configRevision: number;
  /** Bumped on local email edits — stale remote polls with older epochs are ignored. */
  emailSyncEpoch: number;

  hydrate: (timeframe?: ChartTimeframe) => Promise<void>;
  openPanel: (tab?: AlertsTabId) => void;
  requestClosePanel: () => void;
  forceClosePanel: () => void;
  setActiveTab: (tab: AlertsTabId) => void;
  /** @deprecated Prefer showNotice for timed toasts. Still clears when null. */
  setNotice: (message: string | null) => void;
  showNotice: (message: string, kind?: TransientNoticeKind) => void;
  clearNoticeIfCurrent: (id: string) => void;

  updateDraftRule: (patch: Partial<AlertRule>) => void;
  setDraftSide: (side: AlertSignalFilter) => void;
  setDraftTimeframe: (timeframe: ChartTimeframe) => void;
  setDraftChannel: (
    channel: keyof AlertRule['channels'],
    enabled: boolean,
  ) => void;
  removeDraftRule: () => void;
  ensureDraftRule: (timeframe: ChartTimeframe) => void;

  setDraftEmail: (address: string) => void;
  beginEmailEdit: () => void;
  applyRemoteEmailStatus: (status: {
    email: string | null;
    verified: boolean;
    verifiedAt?: string | null;
    awaitingVerification?: boolean;
    confirmationAvailable?: boolean;
    requestEpoch?: number;
  }) => void;
  addDestination: (
    kind: DestinationKind,
    url: string,
  ) => Promise<{ ok: boolean; message: string }>;
  removeDestination: (id: string) => Promise<void>;

  saveDraft: () => Promise<{ ok: boolean; message: string }>;
  discardDraft: () => void;
  openDiscard: () => void;
  closeDiscard: () => void;
  keepEditing: () => void;

  pushEvent: (event: AlertEventRecord) => void;
  setEvaluationCursor: (
    lastEvaluated: Record<string, number>,
    recentEventIds: string[],
  ) => Promise<void>;
}

const empty = createEmptyAlertsConfig(toAlertTimeframe(DEFAULT_TIMEFRAME));

export const useAlertsStore = create<AlertsStore>((set, get) => ({
  hydrated: false,
  panelOpen: false,
  activeTab: 'this-chart',
  saved: empty,
  draft: cloneConfig(empty),
  dirty: false,
  saving: false,
  error: null,
  discardOpen: false,
  closeConfirmOpen: false,
  recentEvents: [],
  lastEvaluated: {},
  recentEventIds: [],
  notice: null,
  emailEditActive: false,
  configRevision: 0,
  emailSyncEpoch: 0,

  hydrate: async (timeframe = toAlertTimeframe(DEFAULT_TIMEFRAME)) => {
    const loaded = await loadAlertsPublicState(toAlertTimeframe(timeframe));
    set({
      hydrated: true,
      saved: loaded.saved,
      draft: cloneConfig(loaded.saved),
      dirty: false,
      lastEvaluated: loaded.lastEvaluated,
      recentEventIds: loaded.recentEventIds,
      error: null,
      emailEditActive: false,
    });
  },

  openPanel: (tab = 'this-chart') =>
    set({ panelOpen: true, activeTab: tab, notice: null }),

  requestClosePanel: () => {
    if (get().dirty) {
      set({ closeConfirmOpen: true });
      return;
    }
    set({ panelOpen: false, closeConfirmOpen: false, discardOpen: false });
  },

  forceClosePanel: () =>
    set({
      panelOpen: false,
      closeConfirmOpen: false,
      discardOpen: false,
    }),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setNotice: (message) =>
    set({
      notice: message
        ? createTransientNotice(message, 'info')
        : null,
    }),

  showNotice: (message, kind = 'success') =>
    set({ notice: createTransientNotice(message, kind) }),

  clearNoticeIfCurrent: (id) =>
    set((state) => ({
      notice: clearIfCurrentNotice(state.notice, id),
    })),

  updateDraftRule: (patch) => {
    const draft = cloneConfig(get().draft);
    if (draft.rules.length === 0) {
      draft.rules = [createDefaultAlertRule(toAlertTimeframe(DEFAULT_TIMEFRAME))];
    }
    draft.rules[0] = {
      ...draft.rules[0],
      ...patch,
      symbol: 'BTCUSDT',
      displaySymbol: 'BTC/USDT',
      strategyId: DEMO_STRATEGY_ID,
    };
    set({
      draft,
      dirty: !configsEqual(get().saved, draft),
      configRevision: get().configRevision + 1,
    });
  },

  setDraftSide: (side) => get().updateDraftRule({ side }),

  setDraftTimeframe: (timeframe) => get().updateDraftRule({ timeframe }),

  setDraftChannel: (channel, enabled) => {
    const draft = cloneConfig(get().draft);
    if (draft.rules.length === 0) {
      draft.rules = [createDefaultAlertRule(toAlertTimeframe(DEFAULT_TIMEFRAME))];
    }
    draft.rules[0] = {
      ...draft.rules[0],
      channels: { ...draft.rules[0].channels, [channel]: enabled },
    };
    set({
      draft,
      dirty: !configsEqual(get().saved, draft),
      configRevision: get().configRevision + 1,
    });
  },

  removeDraftRule: () => {
    const draft = cloneConfig(get().draft);
    draft.rules = [];
    set({
      draft,
      dirty: !configsEqual(get().saved, draft),
      configRevision: get().configRevision + 1,
    });
  },

  ensureDraftRule: (timeframe) => {
    const draft = cloneConfig(get().draft);
    if (draft.rules.length === 0) {
      draft.rules = [createDefaultAlertRule(timeframe)];
      set({
        draft,
        dirty: !configsEqual(get().saved, draft),
        configRevision: get().configRevision + 1,
      });
    }
  },

  beginEmailEdit: () =>
    set({
      emailEditActive: true,
      emailSyncEpoch: get().emailSyncEpoch + 1,
    }),

  setDraftEmail: (address) => {
    const draft = cloneConfig(get().draft);
    // Keep raw keystrokes in draft; trim only for comparisons / submit paths.
    const nextAddress = address;
    const previous = draft.email?.address?.toLowerCase() ?? '';
    const changed = nextAddress.trim().toLowerCase() !== previous.trim();
    draft.email = nextAddress.trim().length > 0
      ? {
          address: nextAddress,
          verified: changed ? false : Boolean(draft.email?.verified),
          confirmationAvailable: true,
          awaitingVerification: changed
            ? false
            : Boolean(draft.email?.awaitingVerification),
          verifiedAt: changed ? null : draft.email?.verifiedAt ?? null,
        }
      : null;
    if (changed && draft.rules[0]) {
      draft.rules[0] = {
        ...draft.rules[0],
        channels: { ...draft.rules[0].channels, email: false },
      };
    }
    set({
      draft,
      dirty: !configsEqual(get().saved, draft),
      emailEditActive: true,
      emailSyncEpoch: changed
        ? get().emailSyncEpoch + 1
        : get().emailSyncEpoch,
      configRevision: get().configRevision + 1,
    });
  },

  applyRemoteEmailStatus: (status) => {
    if (
      !shouldApplyRemoteEmailStatus({
        requestEpoch: status.requestEpoch,
        currentEpoch: get().emailSyncEpoch,
      })
    ) {
      return;
    }

    const draft = cloneConfig(get().draft);
    const saved = cloneConfig(get().saved);
    const merged = mergeRemoteEmailStatus({
      draftEmail: draft.email,
      savedEmail: saved.email,
      status,
      emailEditActive: get().emailEditActive,
    });

    draft.email = merged.draftEmail;
    saved.email = merged.savedEmail;

    const verifiedForDraft =
      Boolean(merged.draftEmail?.verified) &&
      Boolean(merged.draftEmail?.address);

    if (draft.rules[0] && !verifiedForDraft) {
      draft.rules[0] = {
        ...draft.rules[0],
        channels: { ...draft.rules[0].channels, email: false },
      };
    }
    if (saved.rules[0] && !status.verified) {
      saved.rules[0] = {
        ...saved.rules[0],
        channels: { ...saved.rules[0].channels, email: false },
      };
    }

    set({
      draft,
      saved,
      dirty: !configsEqual(saved, draft),
      emailEditActive: merged.emailEditActive,
    });
  },

  addDestination: async (kind, url) => {
    const id = `dest-${kind}-${Date.now()}`;
    const state = get();
    const result = await commitAddDestination({
      kind,
      url,
      id,
      saved: state.saved,
      draft: state.draft,
      secrets: {
        save: saveDestinationSecret,
        read: async () => null,
        remove: deleteDestinationSecret,
      },
    });
    if (!result.ok) {
      return { ok: false, message: result.message };
    }
    set({
      draft: result.draft,
      dirty: !configsEqual(state.saved, result.draft),
      error: null,
      configRevision: state.configRevision + 1,
    });
    return { ok: true, message: result.message };
  },

  removeDestination: async (id) => {
    const state = get();
    const draft = await commitRemoveDestination({
      destinationId: id,
      saved: state.saved,
      draft: state.draft,
      secrets: {
        save: saveDestinationSecret,
        read: async () => null,
        remove: deleteDestinationSecret,
      },
    });
    set({
      draft,
      dirty: !configsEqual(state.saved, draft),
      configRevision: state.configRevision + 1,
    });
  },

  saveDraft: async () => {
    const revisionAtStart = get().configRevision;
    const previousSaved = cloneConfig(get().saved);
    const draft = cloneConfig(get().draft);
    if (draft.rules.length > 1) {
      draft.rules = draft.rules.slice(0, 1);
    }
    const hasEmail = Boolean(draft.email?.verified && draft.email.address);
    const hasDiscord = draft.destinations.some((item) => item.kind === 'discord');
    const hasWebhook = draft.destinations.some((item) => item.kind === 'webhook');
    const validation = validateAlertDraftForSave({
      draft,
      hasEmail,
      hasDiscord,
      hasWebhook,
    });
    if (!validation.ok) {
      set({
        saving: false,
        error: validation.message,
        notice: createTransientNotice(validation.message, 'info'),
      });
      return { ok: false, message: validation.message };
    }
    const { lastEvaluated, recentEventIds } = get();
    set({ saving: true, error: null });
    const result = await commitSaveDraft({
      revisionAtStart,
      previousSaved,
      draftToPersist: draft,
      lastEvaluated,
      recentEventIds,
      publicStore: { save: saveAlertsPublicState },
      secrets: {
        save: saveDestinationSecret,
        read: async () => null,
        remove: deleteDestinationSecret,
      },
      getCurrentRevision: () => get().configRevision,
      getCurrentDraft: () => get().draft,
    });
    if (!result.ok) {
      set({
        saving: false,
        error: result.message,
        notice: null,
      });
      return { ok: false, message: result.message };
    }
    set({
      saved: result.saved,
      draft: result.draft,
      dirty: result.dirty,
      saving: false,
      notice: createTransientNotice(result.message, 'success'),
      closeConfirmOpen: false,
      discardOpen: false,
      emailEditActive: false,
    });
    return { ok: true, message: result.message };
  },

  discardDraft: () => {
    const state = get();
    const orphanIds = draftOnlyDestinationIds(
      state.draft.destinations.map((item) => item.id),
      state.saved.destinations.map((item) => item.id),
    );
    void Promise.all(orphanIds.map((id) => deleteDestinationSecret(id)));
    set({
      draft: cloneConfig(state.saved),
      dirty: false,
      discardOpen: false,
      closeConfirmOpen: false,
      notice: null,
      error: null,
      emailEditActive: false,
      configRevision: state.configRevision + 1,
      emailSyncEpoch: state.emailSyncEpoch + 1,
    });
  },

  openDiscard: () => set({ discardOpen: true }),
  closeDiscard: () => set({ discardOpen: false }),
  keepEditing: () => set({ discardOpen: false, closeConfirmOpen: false }),

  pushEvent: (event) =>
    set((state) => ({
      recentEvents: [event, ...state.recentEvents].slice(0, 30),
      notice: createTransientNotice(
        `${event.signal.side.toUpperCase()} · BTC/USDT · ${event.signal.timeframe}`,
        'event',
      ),
    })),

  setEvaluationCursor: async (lastEvaluated, recentEventIds) => {
    const { saved } = get();
    set({ lastEvaluated, recentEventIds });
    try {
      await saveAlertsPublicState({
        version: 1,
        saved,
        lastEvaluated,
        recentEventIds,
      });
    } catch {
      // Non-fatal — in-memory cursor still advances.
    }
  },
}));

export type { EmailDestinationConfig };
