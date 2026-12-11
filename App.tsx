import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as NavigationBar from 'expo-navigation-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from './src/constants/theme';
import { useAppFonts } from './src/hooks/useAppFonts';
import { ChartScreen } from './src/screens/ChartScreen';

SplashScreen.preventAutoHideAsync().catch(() => {
  // Splash may already be hidden in fast refresh / tests.
});

export default function App() {
  const { fontsLoaded, fontError } = useAppFonts();

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    // Runtime light button icons on dark UI; plugin sets the initial native style.
    NavigationBar.setStyle('light');
  }, []);

  if (!fontsLoaded && !fontError) {
    return <View style={styles.root} />;
  }

  return (
    <SafeAreaProvider style={styles.root}>
      <StatusBar style="light" />
      <ChartScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.backgroundMain,
  },
});
