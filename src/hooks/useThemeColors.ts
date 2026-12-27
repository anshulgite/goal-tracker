/**
 * Returns the active color palette for the current theme.
 * Reads from AppThemeContext so manual Light/Dark toggles update every screen live,
 * and falls back to the system preference (defaulting to light) if used standalone.
 */

import { useColorScheme } from 'react-native';

import { Colors, type ThemeColors } from '@/constants/theme';
import { useOptionalAppTheme } from '@/context/ThemeContext';

export function useThemeColors(): ThemeColors {
  const themeContext = useOptionalAppTheme();
  const systemScheme = useColorScheme();

  if (themeContext) {
    return themeContext.colors;
  }

  return systemScheme === 'dark' ? Colors.dark : Colors.light;
}
