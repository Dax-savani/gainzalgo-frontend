/**
 * Centralized GainzAlgo Mobile design tokens.
 *
 * Verified values come from gainzalgo.com/charts mobile measurements
 * (CSS pixels on a ~440×956 viewport). Prefer these over approximate
 * legacy values. Legacy export keys are preserved as aliases so existing
 * screens keep compiling; Phase 02 screens should migrate to the named
 * verified tokens.
 */
import { fontFamilies } from './fonts';

/** Re-export so UI modules can take fonts from one stable theme entrypoint. */
export { fontFamilies } from './fonts';
export type { AppFontFamily } from './fonts';

/** Official brand / logo green — do not confuse with app accent. */
export const brandColors = {
  logoGreen: '#00B822',
} as const;

/** Application accent (popups, selected chips, glow). */
export const accentColors = {
  primary: '#53F445',
  dimmed: '#3DB332',
  glow: '#53F4451F',
  selectedShadow: 'rgba(83,244,69,0.35)',
} as const;

export const popupColors = {
  background: '#0A0A0A',
  surface: '#101210',
  border: 'rgba(83,244,69,0.26)',
  ring: 'rgba(83,244,69,0.45)',
  foreground: '#F4F7F4',
} as const;

export const surfaceColors = {
  base: '#050508',
  surface1: '#0A0A0D',
  surface2: '#101014',
  surface3: '#16161C',
  controlBorder: '#1E1E28',
  drawingPanel: '#10141E',
  drawingBorder: 'rgba(255,255,255,0.2)',
} as const;

export const fieldColors = {
  border: '#60616B',
  borderHover: '#888A94',
  background: '#050508',
} as const;

export const textColors = {
  primary: '#F0F0F2',
  popupForeground: '#F4F7F4',
  white: '#FFFFFF',
  muted: '#6B7280',
  information: '#9CA3AF',
  onAccent: '#000000',
} as const;

export const chartColors = {
  background: '#0A0A0D',
  upCandle: '#2EE6A8',
  downCandle: '#FF4D6D',
  grid: '#2A2E39',
  crosshair: '#758696',
  buyMarker: '#1BFF29',
  sellMarker: '#FF0000',
  signalLabel: '#000000',
} as const;

/**
 * Website OKLCH tokens converted to sRGB hex approximations.
 * Prefer measured hex tokens above when both exist.
 * Conversion note: OKLCH→hex values below are approximations for native use.
 */
export const oklchTokensApprox = {
  background: '#141218', // oklch(10% .01 270) — approximation
  foreground: '#FAFAFA', // oklch(98% 0 0) — approximation
  card: '#1A1820', // oklch(13% .01 270) — approximation
  primary: '#53F445', // oklch(85% .25 142) — aligned to measured accent
  secondary: '#24222A', // oklch(18% .01 270) — approximation
  muted: '#2E2C34', // oklch(22% .01 270) — approximation
  mutedForeground: '#A3A3A3', // oklch(65% 0 0) — approximation
  border: '#37353E', // oklch(25% .01 270) — approximation
  input: '#6B6973', // oklch(43% .01 270) — approximation
  destructive: '#E5484D', // oklch(55% .22 25) — approximation
} as const;

/**
 * Shared color map used by existing components.
 * Accent #54EF35 is retired in favour of verified #53F445.
 * Surface aliases map to verified website surfaces.
 */
export const colors = {
  // Verified brand + accent
  logoGreen: brandColors.logoGreen,
  accentPrimary: accentColors.primary,
  accentDimmed: accentColors.dimmed,
  accentGlow: accentColors.glow,

  // Popup
  popupBackground: popupColors.background,
  popupSurface: popupColors.surface,
  popupBorder: popupColors.border,
  popupRing: popupColors.ring,
  popupForeground: popupColors.foreground,

  // Surfaces
  baseBackground: surfaceColors.base,
  surface1: surfaceColors.surface1,
  surface2: surfaceColors.surface2,
  surface3: surfaceColors.surface3,
  controlBorder: surfaceColors.controlBorder,
  drawingPanel: surfaceColors.drawingPanel,
  drawingBorder: surfaceColors.drawingBorder,

  // Fields
  fieldBorder: fieldColors.border,
  fieldBorderHover: fieldColors.borderHover,
  fieldBackground: fieldColors.background,

  // Text (verified)
  textPrimary: textColors.primary,
  textMuted: textColors.muted,
  textInformation: textColors.information,
  textWhite: textColors.white,
  textOnAccent: textColors.onAccent,

  // Chart — verified keys for new UI; legacy candle/grid/signal values
  // retained below so Phase 01 does not alter the live chart canvas.
  chartBackground: chartColors.background,
  chartCrosshair: chartColors.crosshair,
  signalLabel: chartColors.signalLabel,
  candleBullish: '#2EE6A8',
  candleBearish: '#FF4D6D',
  chartGrid: '#2B303A',
  signalBuy: '#19FF00',
  signalSell: '#FF0000',

  // ---- Legacy aliases (backward compatible) ----
  // Surfaces keep prior values so Phase 01 does not restyle every screen /
  // the live chart canvas. Prefer surface1 / baseBackground in new UI.
  backgroundMain: '#0C0C0E',
  backgroundPanel: '#0C0C0C',
  backgroundSecondary: '#151515',
  backgroundInput: '#08080A',
  border: '#292930',
  borderSubtle: '#1C1C22',
  textSecondary: '#89909C',
  /** @deprecated Use accentPrimary — retired approximate #54EF35 */
  accentGreen: accentColors.primary,
  accentGreenMuted: accentColors.glow,
  accentGreenSoft: 'rgba(83, 244, 69, 0.08)',
  accentGreenBorder: popupColors.ring,
  overlay: 'rgba(0,0,0,0.28)',
  overlayStrong: 'rgba(0,0,0,0.5)',
  disabled: 'rgba(137, 144, 156, 0.45)',
} as const;

/** Reference spacing scale from website measurements (logical units). */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  /** Explicit measured steps */
  2: 2,
  4: 4,
  6: 6,
  8: 8,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  18: 18,
  20: 20,
} as const;

export const radii = {
  xs: 4,
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  sheet: 22,
  pill: 999,
  /** Legacy alias */
  // previous sm was 6 — prefer tokens above
} as const;

export const borders = {
  hairline: 1,
  thin: 1,
  accent: 1.5,
} as const;

/**
 * Visible control heights from website + mobile touch targets.
 * Prefer `touch` / `button` for interactive hit areas (~48dp).
 */
export const controlHeights = {
  compact: 32,
  standard: 44,
  touch: 48,
  button: 48,
  segmented: 32,
  sheetHandle: 8,
  sheetHandleCompact: 4,
  /** Legacy smaller chrome — avoid for new interactive controls */
  legacyCompact: 28,
} as const;

export const iconSizes = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  brand: 17,
} as const;

export const touchTargets = {
  /** Approximate Android 48dp target for interactive areas. */
  min: 48,
} as const;

export const shadows = {
  accentGlow: {
    shadowColor: accentColors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  panelGlow: {
    shadowColor: accentColors.primary,
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },
  segmentedSelected: {
    shadowColor: accentColors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
} as const;

/**
 * Verified typography scale (CSS px references → RN logical units).
 * Font family is Inter once expo-font has loaded.
 */
export const typography = {
  compact: {
    fontFamily: fontFamilies.interSemiBold,
    fontSize: 11,
    lineHeight: 16.5,
    fontWeight: '600' as const,
  },
  segmented: {
    fontFamily: fontFamilies.interSemiBold,
    fontSize: 11,
    lineHeight: 16.5,
    fontWeight: '600' as const,
  },
  smallControl: {
    fontFamily: fontFamilies.interMedium,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  option: {
    fontFamily: fontFamilies.interMedium,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as const,
  },
  input: {
    fontFamily: fontFamilies.interRegular,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
  sheetTitle: {
    fontFamily: fontFamilies.interSemiBold,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600' as const,
    letterSpacing: -0.4,
  },
  brandWordmark: {
    fontFamily: fontFamilies.interBold,
    fontSize: 22,
    // Must exceed fontSize so Inter descenders (e.g. "g") are not clipped.
    lineHeight: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.8932,
  },
  // ---- Legacy aliases used by existing screens ----
  badge: {
    fontFamily: fontFamilies.interSemiBold,
    fontSize: 11,
    lineHeight: 16.5,
    fontWeight: '600' as const,
    letterSpacing: 0.2,
  },
  label: {
    fontFamily: fontFamilies.interMedium,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
  },
  title: {
    fontFamily: fontFamilies.interSemiBold,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  body: {
    fontFamily: fontFamilies.interRegular,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  caption: {
    fontFamily: fontFamilies.interRegular,
    fontSize: 11,
    lineHeight: 16.5,
    fontWeight: '400' as const,
  },
  micro: {
    fontFamily: fontFamilies.interRegular,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '400' as const,
  },
  ohlc: {
    fontFamily: fontFamilies.interRegular,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '400' as const,
  },
} as const;

export type ThemeColors = typeof colors;
