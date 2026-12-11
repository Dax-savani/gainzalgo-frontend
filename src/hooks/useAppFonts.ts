import { useFonts } from 'expo-font';

import { fontAssets } from '../constants/fontAssets';

/**
 * Loads Inter weights required by the design system.
 * Coordinate with SplashScreen so the UI does not flash system fonts.
 */
export function useAppFonts(): {
  fontsLoaded: boolean;
  fontError: Error | null;
} {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular: fontAssets.Inter_400Regular,
    Inter_500Medium: fontAssets.Inter_500Medium,
    Inter_600SemiBold: fontAssets.Inter_600SemiBold,
    Inter_700Bold: fontAssets.Inter_700Bold,
  });

  return {
    fontsLoaded,
    fontError: fontError ?? null,
  };
}
