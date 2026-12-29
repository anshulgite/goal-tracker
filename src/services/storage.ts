/**
 * Storage abstraction layer with isolated Real vs Demo namespaces.
 * Backend analogy: Spring Boot profiles (`real` vs `demo`) behind a single
 * Repository interface — UI components never touch AsyncStorage directly.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import { createDemoSeedSnapshot, createEmptySnapshot } from '@/services/seedData';
import type {
  AppDataSnapshot,
  DataMode,
  Goal,
  GoalLog,
  Habit,
  MoodEntry,
  Task,
} from '@/types';

const MODE_KEY = '@goal_tracker_mode';
const THEME_KEY = '@goal_tracker/theme_mode';

function buildKeys(mode: DataMode) {
  const prefix = mode === 'demo' ? '@goal_tracker_demo_v2' : '@goal_tracker_real';
  return {
    habits: `${prefix}_habits_v1`,
    goals: `${prefix}_goals_v1`,
    goalLogs: `${prefix}_goal_logs_v1`,
    tasks: `${prefix}_tasks_v1`,
    moods: `${prefix}_moods_v1`,
  } as const;
}

export type ThemePreference = 'light' | 'dark';

export interface DataRepository {
  loadDataMode(): Promise<DataMode>;
  saveDataMode(mode: DataMode): Promise<void>;
  loadSnapshot(mode: DataMode): Promise<AppDataSnapshot>;
  saveHabits(mode: DataMode, habits: Habit[]): Promise<void>;
  saveGoals(mode: DataMode, goals: Goal[]): Promise<void>;
  saveGoalLogs(mode: DataMode, logs: GoalLog[]): Promise<void>;
  saveTasks(mode: DataMode, tasks: Task[]): Promise<void>;
  saveMoods(mode: DataMode, moods: MoodEntry[]): Promise<void>;
  resetDemoData(): Promise<AppDataSnapshot>;
  loadThemePreference(): Promise<ThemePreference | null>;
  saveThemePreference(mode: ThemePreference): Promise<void>;
}

function isClientRuntime(): boolean {
  return typeof window !== 'undefined' || typeof navigator !== 'undefined';
}

function parseArray<T>(raw: string | null): T[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : null;
  } catch {
    return null;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  if (!isClientRuntime()) return;
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors gracefully in v1
  }
}

export function createDataRepository(): DataRepository {
  async function persistFullSnapshot(mode: DataMode, snapshot: AppDataSnapshot): Promise<void> {
    const keys = buildKeys(mode);
    await Promise.all([
      writeJson(keys.habits, snapshot.habits),
      writeJson(keys.goals, snapshot.goals),
      writeJson(keys.goalLogs, snapshot.goalLogs),
      writeJson(keys.tasks, snapshot.tasks),
      writeJson(keys.moods, snapshot.moods),
    ]);
  }

  return {
    async loadDataMode(): Promise<DataMode> {
      if (!isClientRuntime()) return 'real';
      try {
        const value = await AsyncStorage.getItem(MODE_KEY);
        return value === 'demo' ? 'demo' : 'real';
      } catch {
        return 'real';
      }
    },

    async saveDataMode(mode: DataMode): Promise<void> {
      if (!isClientRuntime()) return;
      try {
        await AsyncStorage.setItem(MODE_KEY, mode);
      } catch {
        // Ignore storage write errors gracefully
      }
    },

    async loadSnapshot(mode: DataMode): Promise<AppDataSnapshot> {
      if (!isClientRuntime()) {
        return mode === 'demo' ? createDemoSeedSnapshot() : createEmptySnapshot();
      }

      const keys = buildKeys(mode);
      try {
        const [rawHabits, rawGoals, rawGoalLogs, rawTasks, rawMoods] = await Promise.all([
          AsyncStorage.getItem(keys.habits),
          AsyncStorage.getItem(keys.goals),
          AsyncStorage.getItem(keys.goalLogs),
          AsyncStorage.getItem(keys.tasks),
          AsyncStorage.getItem(keys.moods),
        ]);

        const isUninitialized =
          rawHabits === null &&
          rawGoals === null &&
          rawGoalLogs === null &&
          rawTasks === null &&
          rawMoods === null;

        if (mode === 'demo' && isUninitialized) {
          const seeded = createDemoSeedSnapshot();
          await persistFullSnapshot('demo', seeded);
          return seeded;
        }

        return {
          habits: parseArray<Habit>(rawHabits) ?? [],
          goals: parseArray<Goal>(rawGoals) ?? [],
          goalLogs: parseArray<GoalLog>(rawGoalLogs) ?? [],
          tasks: parseArray<Task>(rawTasks) ?? [],
          moods: parseArray<MoodEntry>(rawMoods) ?? [],
          plans: [],
          meetings: [],
        };
      } catch {
        return mode === 'demo' ? createDemoSeedSnapshot() : createEmptySnapshot();
      }
    },

    async saveHabits(mode: DataMode, habits: Habit[]): Promise<void> {
      await writeJson(buildKeys(mode).habits, habits);
    },

    async saveGoals(mode: DataMode, goals: Goal[]): Promise<void> {
      await writeJson(buildKeys(mode).goals, goals);
    },

    async saveGoalLogs(mode: DataMode, logs: GoalLog[]): Promise<void> {
      await writeJson(buildKeys(mode).goalLogs, logs);
    },

    async saveTasks(mode: DataMode, tasks: Task[]): Promise<void> {
      await writeJson(buildKeys(mode).tasks, tasks);
    },

    async saveMoods(mode: DataMode, moods: MoodEntry[]): Promise<void> {
      await writeJson(buildKeys(mode).moods, moods);
    },

    async resetDemoData(): Promise<AppDataSnapshot> {
      const seeded = createDemoSeedSnapshot();
      await persistFullSnapshot('demo', seeded);
      return seeded;
    },

    async loadThemePreference(): Promise<ThemePreference | null> {
      if (!isClientRuntime()) return null;
      try {
        const value = await AsyncStorage.getItem(THEME_KEY);
        if (value === 'light' || value === 'dark') return value;
        return null;
      } catch {
        return null;
      }
    },

    async saveThemePreference(mode: ThemePreference): Promise<void> {
      if (!isClientRuntime()) return;
      try {
        await AsyncStorage.setItem(THEME_KEY, mode);
      } catch {
        // Ignore storage write errors gracefully
      }
    },
  };
}
