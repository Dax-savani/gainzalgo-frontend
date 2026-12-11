/**
 * SecureStore deletion policy for alert destinations.
 *
 * Draft edits must not destroy secrets still required by the saved config.
 * Secrets are removed only for draft-only destinations, or for saved
 * destinations that are absent after a successful Save.
 */

export function shouldDeleteDestinationSecretImmediately(options: {
  destinationId: string;
  savedDestinationIds: readonly string[];
}): boolean {
  return !options.savedDestinationIds.includes(options.destinationId);
}

/** Ids present on the previous saved config but missing after Save. */
export function destinationIdsRemovedBySave(
  previousSavedIds: readonly string[],
  nextSavedIds: readonly string[],
): string[] {
  return previousSavedIds.filter((id) => !nextSavedIds.includes(id));
}

/** Draft destinations that are not part of the saved configuration. */
export function draftOnlyDestinationIds(
  draftIds: readonly string[],
  savedIds: readonly string[],
): string[] {
  return draftIds.filter((id) => !savedIds.includes(id));
}

/**
 * After Save completes, decide whether the in-memory draft should be replaced
 * by the persisted snapshot or kept (user edited during the await).
 */
export function resolvePostSaveDraftState<T>(options: {
  revisionAtStart: number;
  currentRevision: number;
  persisted: T;
  currentDraft: T;
  configsEqual: (a: T, b: T) => boolean;
}): { draft: T; dirty: boolean } {
  if (options.currentRevision !== options.revisionAtStart) {
    return {
      draft: options.currentDraft,
      dirty: !options.configsEqual(options.persisted, options.currentDraft),
    };
  }
  return { draft: options.persisted, dirty: false };
}
