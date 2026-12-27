/**
 * Storage abstraction layer (Repository interface + AsyncStorage adapter).
 * Backend analogy: Spring Data Repository interface with local persistence impl.
 *
 * UI components must never import AsyncStorage directly — all reads/writes go
 * through this module (called from Context / Services).
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AppDataSnapshot, Goal, GoalLog, Habit, MoodEntry } from '@/types';

const STORAGE_KEYS = {
  themeMode: '@goal_tracker/theme_mode',
  habits: '@goal_tracker/habits_v2',
  goals: '@goal_tracker/goals_v2',
  goalLogs: '@goal_tracker/goal_logs_v1',
  moods: '@goal_tracker/moods_v2',
} as const;

export type ThemePreference = 'light' | 'dark';

export interface DataRepository {
  loadAll(): Promise<Partial<AppDataSnapshot>>;
  saveHabits(habits: Habit[]): Promise<void>;
  saveGoals(goals: Goal[]): Promise<void>;
  saveGoalLogs(logs: GoalLog[]): Promise<void>;
  saveMoods(moods: MoodEntry[]): Promise<void>;
  loadThemePreference(): Promise<ThemePreference | null>;
  saveThemePreference(mode: ThemePreference): Promise<void>;
}

function isClientRuntime(): boolean {
  return typeof window !== 'undefined' || typeof navigator !== 'undefined';
}

export function createDataRepository(): DataRepository {
  return {
    async loadAll(): Promise<Partial<AppDataSnapshot>> {
      if (!isClientRuntime()) return {};
      try {
        const [rawHabits, rawGoals, rawGoalLogs, rawMoods] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.habits),
          AsyncStorage.getItem(STORAGE_KEYS.goals),
          AsyncStorage.getItem(STORAGE_KEYS.goalLogs),
          AsyncStorage.getItem(STORAGE_KEYS.moods),
        ]);

        const habits = rawHabits ? (JSON.parse(rawHabits) as Habit[]) : undefined;
        const goals = rawGoals ? (JSON.parse(rawGoals) as Goal[]) : undefined;
        const goalLogs = rawGoalLogs ? (JSON.parse(rawGoalLogs) as GoalLog[]) : undefined;
        const moods = rawMoods ? (JSON.parse(rawMoods) as MoodEntry[]) : undefined;

        return { habits, goals, goalLogs, moods };
      } catch {
        return {};
      }
    },

    async saveHabits(habits: Habit[]): Promise<void> {
      if (!isClientRuntime()) return;
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.habits, JSON.stringify(habits));
      } catch {
        // Ignore storage write errors gracefully in v1
      }
    },

    async saveGoals(goals: Goal[]): Promise<void> {
      if (!isClientRuntime()) return;
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.goals, JSON.stringify(goals));
      } catch {
        // Ignore storage write errors gracefully in v1
      }
    },

    async saveGoalLogs(logs: GoalLog[]): Promise<void> {
      if (!isClientRuntime()) return;
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.goalLogs, JSON.stringify(logs));
      } catch {
        // Ignore storage write errors gracefully in v1
      }
    },

    async saveMoods(moods: MoodEntry[]): Promise<void> {
      if (!isClientRuntime()) return;
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.moods, JSON.stringify(moods));
      } catch {
        // Ignore storage write errors gracefully in v1
      }
    },

    async loadThemePreference(): Promise<ThemePreference | null> {
      if (!isClientRuntime()) return null;
      try {
        const value = await AsyncStorage.getItem(STORAGE_KEYS.themeMode);
        if (value === 'light' || value === 'dark') return value;
        return null;
      } catch {
        return null;
      }
    },

    async saveThemePreference(mode: ThemePreference): Promise<void> {
      if (!isClientRuntime()) return;
      try {
        await AsyncStorage.setItem(STORAGE_KEYS.themeMode, mode);
      } catch {
        // Ignore storage write errors gracefully
      }
    },
  };
}
