/**
 * Bottom-sheet styling foundation from verified website variants.
 * Phase 01 exposes tokens + helpers; existing modals keep their behavior
 * until Phase 02 migrates panels.
 */
import { colors, oklchTokensApprox, radii, spacing } from './theme';

export type SheetVariant =
  | 'chartOptions'
  | 'alerts'
  | 'chartSettings'
  | 'indicatorSettings'
  | 'drawingTools';

export interface SheetTokens {
  background: string;
  borderColor: string;
  borderWidth: number;
  topRadius: number;
  bottomRadius: number;
  maxHeightRatio: number;
  contentPaddingHorizontal: number;
  outerPaddingBottom: number;
  handleWidth: number;
  handleHeight: number;
  handleTopMargin: number;
  handleColor: string;
}

const sharedMain: Omit<
  SheetTokens,
  'contentPaddingHorizontal' | 'handleWidth' | 'handleHeight' | 'handleTopMargin'
> = {
  background: colors.popupBackground,
  borderColor: colors.popupBorder,
  borderWidth: 1,
  topRadius: radii.sheet,
  bottomRadius: 0,
  maxHeightRatio: 0.9,
  outerPaddingBottom: spacing[18],
  // Website handle: oklch(22% .01 270) — muted surface, not bright gray.
  handleColor: oklchTokensApprox.muted,
};

export const sheetVariants: Record<SheetVariant, SheetTokens> = {
  chartOptions: {
    ...sharedMain,
    contentPaddingHorizontal: spacing[16],
    handleWidth: 100,
    handleHeight: 8,
    handleTopMargin: spacing[16],
  },
  alerts: {
    ...sharedMain,
    contentPaddingHorizontal: spacing[16],
    handleWidth: 100,
    handleHeight: 8,
    handleTopMargin: spacing[16],
  },
  chartSettings: {
    ...sharedMain,
    contentPaddingHorizontal: spacing[20],
    handleWidth: 40,
    handleHeight: 4,
    handleTopMargin: spacing[8],
  },
  indicatorSettings: {
    ...sharedMain,
    contentPaddingHorizontal: spacing[16],
    handleWidth: 40,
    handleHeight: 4,
    handleTopMargin: spacing[8],
  },
  drawingTools: {
    background: colors.drawingPanel,
    borderColor: colors.drawingBorder,
    borderWidth: 1,
    topRadius: radii.xl,
    bottomRadius: 0,
    maxHeightRatio: 0.85,
    contentPaddingHorizontal: spacing[16],
    outerPaddingBottom: spacing[16],
    // Match Chart options handle / header chrome metrics (panel fill stays slate).
    handleWidth: 100,
    handleHeight: 8,
    handleTopMargin: spacing[16],
    handleColor: oklchTokensApprox.muted,
  },
};

export const sheetTitleStyle = {
  fontSize: 16,
  fontWeight: '600' as const,
  lineHeight: 24,
  letterSpacing: -0.4,
  textAlign: 'center' as const,
  color: colors.popupForeground,
};
