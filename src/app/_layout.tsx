/**
 * Root layout navigator (Stack).
 * Backend analogy: Application entry point wiring global providers and top-level route groups.
 */

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConfettiCelebration } from '@/components/ConfettiCelebration';
import { AppDataProvider, useAppData } from '@/context/AppDataContext';
import { AppThemeProvider, useAppTheme } from '@/context/ThemeContext';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { isDark, colors } = useAppTheme();
  const { celebration, dismissCelebration } = useAppData();

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  const navigationTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.card,
        text: colors.text,
        border: colors.border,
        primary: colors.habit,
        notification: colors.goal,
      },
    };
  }, [isDark, colors]);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="goal/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="modal/add"
          options={{ presentation: 'modal', headerShown: false }}
        />
      </Stack>
      <ConfettiCelebration
        visible={celebration !== null}
        title={celebration?.title}
        triggerKey={celebration?.nonce}
        onFinish={dismissCelebration}
      />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AppDataProvider>
          <RootNavigator />
        </AppDataProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
