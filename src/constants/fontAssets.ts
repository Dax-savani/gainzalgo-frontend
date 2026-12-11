/**
 * Metro-bundled Inter TTF modules for expo-font.
 * Keep separate from fonts.ts so Node unit tests can import token modules.
 */
export const fontAssets = {
  Inter_400Regular: require('../../assets/fonts/Inter_400Regular.ttf'),
  Inter_500Medium: require('../../assets/fonts/Inter_500Medium.ttf'),
  Inter_600SemiBold: require('../../assets/fonts/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('../../assets/fonts/Inter_700Bold.ttf'),
} as const;
