/** Ordinary success / event toasts auto-dismiss after this duration. */
export const TRANSIENT_NOTICE_DURATION_MS = 5_000;

export type TransientNoticeKind = 'success' | 'event' | 'info';

export interface TransientNotice {
  id: string;
  message: string;
  kind: TransientNoticeKind;
  createdAt: number;
  expiresAt: number;
}

let noticeSequence = 0;

/** Test helper — resets the monotonic id counter. */
export function resetTransientNoticeSequence(): void {
  noticeSequence = 0;
}

export function createTransientNotice(
  message: string,
  kind: TransientNoticeKind = 'success',
  now: number = Date.now(),
  durationMs: number = TRANSIENT_NOTICE_DURATION_MS,
): TransientNotice {
  noticeSequence += 1;
  return {
    id: `notice-${noticeSequence}`,
    message,
    kind,
    createdAt: now,
    expiresAt: now + durationMs,
  };
}

export function isTransientNoticeExpired(
  notice: TransientNotice | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!notice) {
    return true;
  }
  return now >= notice.expiresAt;
}

export function clearIfCurrentNotice(
  current: TransientNotice | null | undefined,
  targetId: string,
): TransientNotice | null {
  if (!current || current.id !== targetId) {
    return current ?? null;
  }
  return null;
}

export type NoticeTimerApi = {
  setTimeout: (handler: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (handle: ReturnType<typeof setTimeout>) => void;
};

/**
 * Schedule a single dismissal for `notice.id`. Returns a cancel function.
 * Callers must cancel the previous schedule before starting a new one.
 */
export function scheduleTransientNoticeDismissal(
  notice: TransientNotice,
  onExpire: (id: string) => void,
  timers: NoticeTimerApi = {
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  },
  now: number = Date.now(),
): () => void {
  const remaining = Math.max(0, notice.expiresAt - now);
  const handle = timers.setTimeout(() => {
    onExpire(notice.id);
  }, remaining);
  return () => {
    timers.clearTimeout(handle);
  };
}
