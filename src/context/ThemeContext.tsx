/**
 * App-wide Light/Dark theme context with manual toggle + persistence.
 * Backend analogy: User-preference provider overriding the system default.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { Colors, type ColorSchemeName, type ThemeColors } from '@/constants/theme';
import { createDataRepository } from '@/services/storage';

export interface AppThemeContextValue {
  scheme: ColorSchemeName;
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  setThemeScheme: (scheme: ColorSchemeName) => void;
}

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

const themeRepository = createDataRepository();

export interface AppThemeProviderProps {
  children: React.ReactNode;
}

export function AppThemeProvider({ children }: AppThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [overrideScheme, setOverrideScheme] = useState<ColorSchemeName | null>(null);

  useEffect(() => {
    let active = true;
    void themeRepository.loadThemePreference().then((saved) => {
      if (active && saved) {
        setOverrideScheme(saved);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const scheme: ColorSchemeName =
    overrideScheme ?? (systemScheme === 'dark' ? 'dark' : 'light');

  const isDark = scheme === 'dark';

  const setThemeScheme = useCallback((nextScheme: ColorSchemeName) => {
    setOverrideScheme(nextScheme);
    void themeRepository.saveThemePreference(nextScheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setOverrideScheme((prev) => {
      const current: ColorSchemeName = prev ?? (systemScheme === 'dark' ? 'dark' : 'light');
      const next: ColorSchemeName = current === 'dark' ? 'light' : 'dark';
      void themeRepository.saveThemePreference(next);
      return next;
    });
  }, [systemScheme]);

  const value = useMemo<AppThemeContextValue>(
    () => ({
      scheme,
      isDark,
      colors: isDark ? Colors.dark : Colors.light,
      toggleTheme,
      setThemeScheme,
    }),
    [scheme, isDark, toggleTheme, setThemeScheme]
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme(): AppThemeContextValue {
  const context = useContext(AppThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within an AppThemeProvider');
  }
  return context;
}

export function useOptionalAppTheme(): AppThemeContextValue | null {
  return useContext(AppThemeContext);
}
