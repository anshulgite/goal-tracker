/**
 * Global application state and data access provider.
 * Backend analogy: Dependency Injection container + reactive in-memory cache
 * backed by the DataRepository layer.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { createDataRepository } from '@/services/storage';
import type {
  Goal,
  GoalHealthStatus,
  GoalLog,
  Habit,
  HeatmapLevel,
  Meeting,
  MoodEntry,
  MoodOption,
  NewGoalInput,
  NewHabitInput,
  Plan,
  ProgressSummary,
  Task,
} from '@/types';
import { formatDisplayDate, getTodayIsoDate, toIsoDate } from '@/utils/dateUtils';
import { calculateProgressSummary, getExpectedProgressPercent, getGoalCardPercent } from '@/utils/progressUtils';

const repository = createDataRepository();

const INITIAL_TIMESTAMP = '2026-12-27T08:00:00.000Z';

function buildMonthCompletionMap(
  year: number,
  monthIndex: number,
  doneDays: readonly number[]
): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const day of doneDays) {
    map[toIsoDate(year, monthIndex, day)] = true;
  }
  return map;
}

const SEED_YEAR = 2026;
const SEED_MONTH_INDEX = 11; // December (0-indexed)

const SEED_HABITS: Habit[] = [
  {
    id: 'habit-wake',
    title: 'Wake by 6',
    shortTitle: 'Wake by 6',
    subtitle: 'Morning routine',
    showOnToday: false,
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 3, 5, 6, 8, 9, 10, 12, 14, 15, 16, 17, 19, 20, 23, 24, 25, 26]
    ),
    streakDays: 4,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-exercise',
    title: 'Exercise',
    shortTitle: 'Exercise',
    subtitle: '30 minutes',
    showOnToday: true,
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 4, 5, 6, 8, 9, 11, 12, 13, 15, 16, 17, 18, 20, 21, 22, 24, 25, 27]
    ),
    streakDays: 5,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-study',
    title: 'Study',
    shortTitle: 'Study',
    subtitle: '1 hour',
    showOnToday: true,
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 3, 4, 5, 7, 8, 9, 10, 12, 14, 15, 16, 18, 19, 21, 22, 23, 25, 26]
    ),
    streakDays: 3,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-no-junk',
    title: 'No junk',
    shortTitle: 'No junk',
    subtitle: 'Clean eating',
    showOnToday: false,
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 3, 4, 6, 7, 9, 10, 11, 13, 14, 15, 16, 17, 19, 20, 21, 22, 24, 25, 26, 27]
    ),
    streakDays: 4,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-read',
    title: 'Read',
    shortTitle: 'Read',
    subtitle: '20 minutes',
    showOnToday: true,
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 3, 4, 5, 7, 8, 9, 11, 12, 14, 15, 16, 17, 19, 20, 21, 22, 23, 25, 26]
    ),
    streakDays: 8,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-water',
    title: 'Drink water',
    shortTitle: 'Water',
    subtitle: '2-3 litres',
    showOnToday: true,
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27]
    ),
    streakDays: 12,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-sleep',
    title: 'Sleep by 11',
    shortTitle: 'Sleep by 11',
    subtitle: 'Rest & recovery',
    showOnToday: false,
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 4, 5, 7, 8, 10, 11, 12, 13, 15, 16, 17, 18, 20, 21, 22, 23, 25, 26, 27]
    ),
    streakDays: 3,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
];

const SEED_GOALS: Goal[] = [
  {
    id: 'goal-books',
    title: 'Read 12 books',
    shortTitle: 'Read books',
    type: 'count',
    category: 'Learning',
    startDate: '2026-04-01',
    deadline: '2027-03-31',
    targetDate: '2027-03-31',
    dueLabel: '31 Mar',
    status: 'active',
    healthStatus: 'on_track',
    currentValue: 9,
    targetValue: 12,
    unit: 'books',
    unitLabel: 'books',
    paceUnitLabel: 'book',
    why: 'Build a consistent learning habit',
    reward: 'Hardcover collector set',
    activityLogs: {
      '2026-12-03': 2,
      '2026-12-07': 3,
      '2026-12-11': 1,
      '2026-12-14': 3,
      '2026-12-18': 2,
      '2026-12-22': 2,
      '2026-12-25': 3,
    },
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'goal-run',
    title: 'Run 100 km',
    shortTitle: 'Run 100 km',
    type: 'amount',
    category: 'Health',
    startDate: '2026-11-15',
    deadline: '2027-02-15',
    targetDate: '2027-02-15',
    dueLabel: '15 Feb',
    status: 'active',
    healthStatus: 'at_risk',
    currentValue: 42,
    targetValue: 100,
    unit: 'km',
    unitLabel: 'km',
    paceUnitLabel: 'km',
    why: 'To feel fit again',
    reward: 'New running shoes',
    activityLogs: {
      '2026-12-02': 2,
      '2026-12-06': 3,
      '2026-12-10': 2,
      '2026-12-15': 3,
      '2026-12-19': 4,
      '2026-12-23': 3,
      '2026-12-26': 4,
    },
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'goal-ship',
    title: 'Ship side project',
    shortTitle: 'Side project',
    type: 'checklist',
    category: 'Career',
    startDate: '2026-12-01',
    deadline: '2027-01-30',
    targetDate: '2027-01-30',
    dueLabel: '30 Jan',
    status: 'active',
    healthStatus: 'behind',
    currentValue: 2,
    targetValue: 5,
    unit: 'steps',
    unitLabel: 'steps',
    paceUnitLabel: 'steps',
    why: 'Launch my first mobile app end-to-end',
    reward: 'Weekend getaway',
    steps: [
      { id: 'ship-1', title: 'Design screens', isCompleted: true },
      { id: 'ship-2', title: 'Build Today screen', isCompleted: true },
      { id: 'ship-3', title: 'Build Tracker & Stats', isCompleted: false },
      { id: 'ship-4', title: 'Test on Android phone', isCompleted: false },
      { id: 'ship-5', title: 'Publish APK with EAS Build', isCompleted: false },
    ],
    activityLogs: {
      '2026-12-04': 2,
      '2026-12-09': 3,
      '2026-12-13': 1,
      '2026-12-17': 2,
      '2026-12-21': 2,
      '2026-12-24': 3,
    },
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
];

const SEED_GOAL_LOGS: GoalLog[] = [
  { id: 'log-run-1', goalId: 'goal-run', amount: 5, date: '2026-12-26' },
  { id: 'log-run-2', goalId: 'goal-run', amount: 3, date: '2026-12-23' },
  { id: 'log-run-3', goalId: 'goal-run', amount: 6, date: '2026-12-20' },
  { id: 'log-books-1', goalId: 'goal-books', amount: 1, date: '2026-12-25' },
  { id: 'log-books-2', goalId: 'goal-books', amount: 1, date: '2026-12-14' },
];

const SEED_DECEMBER_MOODS: readonly MoodOption[] = [
  'sad',
  'blank',
  'blank',
  'sad',
  'happy',
  'happy',
  'blank',
  'stressed',
  'tired',
  'sad',
  'blank',
  'blank',
  'happy',
  'happy',
  'blank',
  'sad',
  'blank',
  'happy',
  'blank',
  'blank',
  'blank',
  'sad',
  'blank',
  'happy',
  'sad',
  'blank',
  'happy',
];

const SEED_MOODS: MoodEntry[] = SEED_DECEMBER_MOODS.map((mood, index) => {
  const date = toIsoDate(SEED_YEAR, SEED_MONTH_INDEX, index + 1);
  return {
    id: `mood-${date}`,
    date,
    mood,
    updatedAt: INITIAL_TIMESTAMP,
  };
});

function deriveGoalHealthStatus(goal: Goal): GoalHealthStatus {
  const actual = getGoalCardPercent(goal);
  if (actual >= 100) return 'on_track';
  const expected = getExpectedProgressPercent(goal);
  if (actual + 5 >= expected) return 'on_track';
  if (actual + 20 >= expected) return 'at_risk';
  return 'behind';
}

function logIntensityLevel(amount: number, targetValue?: number): HeatmapLevel {
  if (!targetValue || targetValue <= 0) return 2;
  const ratio = amount / targetValue;
  if (ratio >= 0.1) return 4;
  if (ratio >= 0.05) return 3;
  if (ratio >= 0.02) return 2;
  return 1;
}

export interface AppDataContextValue {
  goals: Goal[];
  goalLogs: GoalLog[];
  plans: Plan[];
  tasks: Task[];
  meetings: Meeting[];
  habits: Habit[];
  todayHabits: Habit[];
  moods: MoodEntry[];
  todayMood: MoodOption | null;
  selectedGoalId: string | null;
  setSelectedGoalId: (goalId: string | null) => void;
  addHabit: (input: NewHabitInput) => void;
  addGoal: (input: NewGoalInput) => void;
  addGoalLog: (goalId: string, amount: number, dateIso: string) => void;
  toggleGoalStep: (goalId: string, stepId: string) => void;
  toggleHabitToday: (habitId: string) => void;
  toggleHabitForDate: (habitId: string, isoDate: string) => void;
  setTodayMood: (mood: MoodOption) => void;
  progressSummary: ProgressSummary;
  isLoading: boolean;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export interface AppDataProviderProps {
  children: React.ReactNode;
}

export function AppDataProvider({ children }: AppDataProviderProps) {
  const [goals, setGoals] = useState<Goal[]>(SEED_GOALS);
  const [goalLogs, setGoalLogs] = useState<GoalLog[]>(SEED_GOAL_LOGS);
  const [plans] = useState<Plan[]>([]);
  const [tasks] = useState<Task[]>([]);
  const [meetings] = useState<Meeting[]>([]);
  const [habits, setHabits] = useState<Habit[]>(SEED_HABITS);
  const [moods, setMoods] = useState<MoodEntry[]>(SEED_MOODS);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    void repository.loadAll().then((snapshot) => {
      if (!active) return;
      if (snapshot.habits && snapshot.habits.length > 0) {
        setHabits(snapshot.habits);
      }
      if (snapshot.goals && snapshot.goals.length > 0) {
        setGoals(snapshot.goals);
      }
      if (snapshot.goalLogs && snapshot.goalLogs.length > 0) {
        setGoalLogs(snapshot.goalLogs);
      }
      if (snapshot.moods && snapshot.moods.length > 0) {
        setMoods(snapshot.moods);
      }
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const addHabit = useCallback((input: NewHabitInput) => {
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle) return;

    const timestamp = new Date().toISOString();
    const subtitle = input.reminderTime
      ? `Reminder ${input.reminderTime}`
      : 'Daily habit';

    const newHabit: Habit = {
      id: `habit-${Date.now()}`,
      title: trimmedTitle,
      shortTitle: trimmedTitle.length > 12 ? `${trimmedTitle.slice(0, 11).trim()}…` : trimmedTitle,
      subtitle,
      showOnToday: true,
      repeatDays:
        input.repeatDays.length > 0
          ? [...input.repeatDays].sort((a, b) => a - b)
          : [0, 1, 2, 3, 4],
      reminderTime: input.reminderTime,
      completedDates: {},
      streakDays: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    setHabits((prev) => {
      const updated = [...prev, newHabit];
      void repository.saveHabits(updated);
      return updated;
    });
  }, []);

  const addGoal = useCallback((input: NewGoalInput) => {
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle) return;

    const timestamp = new Date().toISOString();
    const isChecklist = input.type === 'checklist';
    const steps = isChecklist ? (input.steps ?? []) : undefined;
    const completedSteps = steps ? steps.filter((step) => step.isCompleted).length : 0;

    const targetValue = isChecklist ? steps?.length ?? 0 : Math.max(0, input.targetValue ?? 0);
    const currentValue = isChecklist ? completedSteps : Math.max(0, input.currentValue ?? 0);
    const unit = isChecklist ? 'steps' : (input.unit ?? '').trim();

    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      title: trimmedTitle,
      shortTitle: trimmedTitle.length > 14 ? `${trimmedTitle.slice(0, 13).trim()}…` : trimmedTitle,
      type: input.type,
      category: 'Personal',
      startDate: input.startDate,
      deadline: input.deadline,
      targetDate: input.deadline,
      dueLabel: formatDisplayDate(input.deadline),
      status: 'active',
      healthStatus: 'on_track',
      currentValue,
      targetValue,
      unit: unit || undefined,
      unitLabel: unit || (isChecklist ? 'steps' : 'units'),
      paceUnitLabel: unit || (isChecklist ? 'steps' : undefined),
      steps,
      why: input.why?.trim() || undefined,
      reward: input.reward?.trim() || undefined,
      reminderTime: input.reminderTime,
      activityLogs: {},
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    setGoals((prev) => {
      const updated = [...prev, newGoal];
      void repository.saveGoals(updated);
      return updated;
    });
  }, []);

  const addGoalLog = useCallback((goalId: string, amount: number, dateIso: string) => {
    if (amount <= 0) return;
    const dateKey = dateIso.slice(0, 10);
    const newLog: GoalLog = {
      id: `log-${Date.now()}`,
      goalId,
      amount,
      date: dateKey,
    };

    setGoalLogs((prev) => {
      const updated = [newLog, ...prev].sort((a, b) => (a.date < b.date ? 1 : -1));
      void repository.saveGoalLogs(updated);
      return updated;
    });

    setGoals((prev) => {
      const updated = prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        const nextCurrent = Number(((goal.currentValue ?? 0) + amount).toFixed(1));
        const nextLevel = logIntensityLevel(amount, goal.targetValue);
        const existingLevel = goal.activityLogs?.[dateKey] ?? 0;
        const mergedLevel = Math.max(existingLevel, nextLevel) as HeatmapLevel;

        const nextGoal: Goal = {
          ...goal,
          currentValue: nextCurrent,
          activityLogs: {
            ...goal.activityLogs,
            [dateKey]: mergedLevel,
          },
          updatedAt: new Date().toISOString(),
        };
        return {
          ...nextGoal,
          healthStatus: deriveGoalHealthStatus(nextGoal),
        };
      });
      void repository.saveGoals(updated);
      return updated;
    });
  }, []);

  const toggleGoalStep = useCallback((goalId: string, stepId: string) => {
    const todayKey = getTodayIsoDate();
    setGoals((prev) => {
      const updated = prev.map((goal) => {
        if (goal.id !== goalId || !goal.steps) return goal;
        const nextSteps = goal.steps.map((step) =>
          step.id === stepId ? { ...step, isCompleted: !step.isCompleted } : step
        );
        const completedCount = nextSteps.filter((step) => step.isCompleted).length;
        const nextGoal: Goal = {
          ...goal,
          steps: nextSteps,
          currentValue: completedCount,
          targetValue: nextSteps.length,
          activityLogs: {
            ...goal.activityLogs,
            [todayKey]: Math.max(goal.activityLogs?.[todayKey] ?? 0, 2) as HeatmapLevel,
          },
          updatedAt: new Date().toISOString(),
        };
        return {
          ...nextGoal,
          healthStatus: deriveGoalHealthStatus(nextGoal),
        };
      });
      void repository.saveGoals(updated);
      return updated;
    });
  }, []);

  const toggleHabitForDate = useCallback((habitId: string, isoDate: string) => {
    const dateKey = isoDate.slice(0, 10);
    setHabits((prev) => {
      const updated = prev.map((habit) => {
        if (habit.id !== habitId) return habit;
        const nextCompleted = !habit.completedDates[dateKey];
        const nextMap: Record<string, boolean> = {
          ...habit.completedDates,
          [dateKey]: nextCompleted,
        };
        if (!nextCompleted) {
          delete nextMap[dateKey];
        }
        return {
          ...habit,
          completedDates: nextMap,
          updatedAt: new Date().toISOString(),
        };
      });
      void repository.saveHabits(updated);
      return updated;
    });
  }, []);

  const toggleHabitToday = useCallback(
    (habitId: string) => {
      toggleHabitForDate(habitId, getTodayIsoDate());
    },
    [toggleHabitForDate]
  );

  const setTodayMood = useCallback((mood: MoodOption) => {
    const today = getTodayIsoDate();
    const timestamp = new Date().toISOString();

    setMoods((prev) => {
      const existingIndex = prev.findIndex((entry) => entry.date === today);
      let updated: MoodEntry[];

      if (existingIndex >= 0) {
        updated = prev.map((entry, idx) =>
          idx === existingIndex ? { ...entry, mood, updatedAt: timestamp } : entry
        );
      } else {
        updated = [
          ...prev,
          { id: `mood-${today}`, date: today, mood, updatedAt: timestamp },
        ];
      }

      void repository.saveMoods(updated);
      return updated;
    });
  }, []);

  const todayHabits = useMemo(
    () => habits.filter((habit) => habit.showOnToday !== false),
    [habits]
  );

  const todayMood = useMemo<MoodOption | null>(() => {
    const today = getTodayIsoDate();
    return moods.find((entry) => entry.date === today)?.mood ?? null;
  }, [moods]);

  const progressSummary = useMemo(
    () => calculateProgressSummary({ goals, plans, tasks, meetings, goalId: selectedGoalId }),
    [goals, plans, tasks, meetings, selectedGoalId]
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      goals,
      goalLogs,
      plans,
      tasks,
      meetings,
      habits,
      todayHabits,
      moods,
      todayMood,
      selectedGoalId,
      setSelectedGoalId,
      addHabit,
      addGoal,
      addGoalLog,
      toggleGoalStep,
      toggleHabitToday,
      toggleHabitForDate,
      setTodayMood,
      progressSummary,
      isLoading,
    }),
    [
      goals,
      goalLogs,
      plans,
      tasks,
      meetings,
      habits,
      todayHabits,
      moods,
      todayMood,
      selectedGoalId,
      addHabit,
      addGoal,
      addGoalLog,
      toggleGoalStep,
      toggleHabitToday,
      toggleHabitForDate,
      setTodayMood,
      progressSummary,
      isLoading,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
