/**
 * Centralized design tokens for Light & Dark themes, spacing, radius, and typography.
 * Rule: UI components must reference these tokens via `useThemeColors()` / `Spacing` /
 * `Radius` / `Typography` instead of hardcoding hex colors or magic numbers.
 */

import '@/global.css';

import { Platform } from 'react-native';

export type HeatmapLevels = readonly [string, string, string, string, string];

export interface ThemeColors {
  background: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  habit: string;
  goal: string;
  mood: string;
  danger: string;
  habitLevels: HeatmapLevels;
  goalLevels: HeatmapLevels;
}

export const Colors = {
  light: {
    background: '#EEF1EC',
    card: '#F9FAF7',
    text: '#232B27',
    muted: '#55615A',
    border: '#D8DFD6',
    habit: '#2F6B4F',
    goal: '#9A4F2C',
    mood: '#545894',
    danger: '#C0392B',
    habitLevels: ['#DFE5DD', '#B6D3C1', '#7FB296', '#498A69', '#1F533A'],
    goalLevels: ['#DFE5DD', '#EACBB6', '#D29A77', '#AC653E', '#763A1C'],
  },
  dark: {
    background: '#141916',
    card: '#1D2420',
    text: '#E3E9E4',
    muted: '#9DAAA1',
    border: '#313B34',
    habit: '#7CC29B',
    goal: '#E09A72',
    mood: '#A9ADE8',
    danger: '#E88B7D',
    habitLevels: ['#28302B', '#27493A', '#35694F', '#52946F', '#8FD6AE'],
    goalLevels: ['#28302B', '#4A3326', '#74472F', '#AD6842', '#F0A87C'],
  },
} as const satisfies Record<'light' | 'dark', ThemeColors>;

export type ColorSchemeName = keyof typeof Colors;
export type ThemeColor = keyof ThemeColors;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const Typography = {
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700' as const,
  },
  subtitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400' as const,
  },
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
