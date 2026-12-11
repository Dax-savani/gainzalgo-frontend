/**
 * GainzAlgo typography foundation — Inter (SIL Open Font License).
 * Native loading uses expo-font + assets under assets/fonts/.
 * Font binary requires live in fontAssets.ts so Node tests can import tokens.
 */
export const fontFamilies = {
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemiBold: 'Inter_600SemiBold',
  interBold: 'Inter_700Bold',
  /**
   * CSS / WebView family name after @font-face injection.
   */
  interCss: 'Inter',
  /**
   * Website stack reference (documentation only).
   */
  websiteStack:
    'var(--font-inter), "Inter", "Inter Fallback", system-ui, sans-serif',
} as const;

export type AppFontFamily =
  (typeof fontFamilies)[keyof typeof fontFamilies];
