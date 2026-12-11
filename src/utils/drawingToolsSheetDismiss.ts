/**
 * Drawing tools header matches Chart options: centered handle + centered title
 * inside shared headerChrome / chromePan (no Close chip).
 */
export const DRAWING_TOOLS_SHEET_DISMISS = {
  interactiveDismiss: true,
  showHandle: true,
  usesSharedTitleRow: true,
  contentPullToDismiss: true,
} as const;
