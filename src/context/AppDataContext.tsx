/**
 * Global application state and data access provider with Dual Data Mode:
 * - 'real' (default): completely clean personal namespace
 * - 'demo': isolated pre-seeded preview namespace (resettable anytime)
 *
 * Backend analogy: Spring Boot profiles (`real` vs `demo`) behind DataRepository.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { createDataRepository } from '@/services/storage';
import type {
  AppDataSnapshot,
  DataMode,
  Goal,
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
  TaskPriority,
} from '@/types';
import { formatDisplayDate, getTodayIsoDate } from '@/utils/dateUtils';
import {
  calculateHabitStreak,
  calculateProgressSummary,
  deriveGoalHealthStatus,
} from '@/utils/progressUtils';

const repository = createDataRepository();

function logIntensityLevel(amount: number, targetValue?: number): HeatmapLevel {
  if (!targetValue || targetValue <= 0) return 2;
  const ratio = amount / targetValue;
  if (ratio >= 0.1) return 4;
  if (ratio >= 0.05) return 3;
  if (ratio >= 0.02) return 2;
  return 1;
}

function normalizeGoals(goals: readonly Goal[]): Goal[] {
  return goals.map((goal) => ({
    ...goal,
    healthStatus: deriveGoalHealthStatus(goal),
  }));
}

function normalizeHabits(habits: readonly Habit[]): Habit[] {
  return habits.map((habit) => ({
    ...habit,
    streakDays: calculateHabitStreak(habit),
  }));
}

export interface NewTaskInput {
  title: string;
  priority?: TaskPriority;
  dueDate?: string;
  notes?: string;
  goalId?: string | null;
  planId?: string | null;
}

export interface AppDataContextValue {
  dataMode: DataMode;
  switchDataMode: (mode: DataMode) => Promise<void>;
  resetDemoData: () => Promise<void>;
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
  updateHabit: (habitId: string, patch: Partial<Pick<Habit, 'title' | 'subtitle' | 'repeatDays' | 'reminderTime' | 'showOnToday'>>) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitToday: (habitId: string) => void;
  toggleHabitForDate: (habitId: string, isoDate: string) => void;
  addGoal: (input: NewGoalInput) => void;
  deleteGoal: (goalId: string) => void;
  addGoalLog: (goalId: string, amount: number, dateIso: string) => void;
  toggleGoalStep: (goalId: string, stepId: string) => void;
  addTask: (input: NewTaskInput) => void;
  toggleTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  setTodayMood: (mood: MoodOption) => void;
  progressSummary: ProgressSummary;
  isLoading: boolean;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export interface AppDataProviderProps {
  children: React.ReactNode;
}

export function AppDataProvider({ children }: AppDataProviderProps) {
  const [dataMode, setDataMode] = useState<DataMode>('real');
  const activeModeRef = useRef<DataMode>('real');

  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalLogs, setGoalLogs] = useState<GoalLog[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const applySnapshot = useCallback((snapshot: AppDataSnapshot) => {
    setHabits(normalizeHabits(snapshot.habits));
    setGoals(normalizeGoals(snapshot.goals));
    setGoalLogs(snapshot.goalLogs);
    setTasks(snapshot.tasks);
    setPlans(snapshot.plans);
    setMeetings(snapshot.meetings);
    setMoods(snapshot.moods);
    setSelectedGoalId(null);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const savedMode = await repository.loadDataMode();
      const snapshot = await repository.loadSnapshot(savedMode);
      if (!active) return;
      activeModeRef.current = savedMode;
      setDataMode(savedMode);
      applySnapshot(snapshot);
      setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [applySnapshot]);

  const switchDataMode = useCallback(
    async (nextMode: DataMode) => {
      setIsLoading(true);
      await repository.saveDataMode(nextMode);
      const snapshot = await repository.loadSnapshot(nextMode);
      activeModeRef.current = nextMode;
      setDataMode(nextMode);
      applySnapshot(snapshot);
      setIsLoading(false);
    },
    [applySnapshot]
  );

  const resetDemoData = useCallback(async () => {
    const freshDemo = await repository.resetDemoData();
    if (activeModeRef.current === 'demo') {
      applySnapshot(freshDemo);
    }
  }, [applySnapshot]);

  // --- Habits CRUD ---
  const addHabit = useCallback((input: NewHabitInput) => {
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle) return;

    const mode = activeModeRef.current;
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
      void repository.saveHabits(mode, updated);
      return updated;
    });
  }, []);

  const updateHabit = useCallback(
    (
      habitId: string,
      patch: Partial<
        Pick<Habit, 'title' | 'subtitle' | 'repeatDays' | 'reminderTime' | 'showOnToday'>
      >
    ) => {
      const mode = activeModeRef.current;
      setHabits((prev) => {
        const updated = prev.map((habit) => {
          if (habit.id !== habitId) return habit;
          const nextTitle = patch.title ? patch.title.trim() : habit.title;
          return {
            ...habit,
            ...patch,
            title: nextTitle,
            shortTitle: nextTitle.length > 12 ? `${nextTitle.slice(0, 11).trim()}…` : nextTitle,
            updatedAt: new Date().toISOString(),
          };
        });
        void repository.saveHabits(mode, updated);
        return updated;
      });
    },
    []
  );

  const deleteHabit = useCallback((habitId: string) => {
    const mode = activeModeRef.current;
    setHabits((prev) => {
      const updated = prev.filter((habit) => habit.id !== habitId);
      void repository.saveHabits(mode, updated);
      return updated;
    });
  }, []);

  const toggleHabitForDate = useCallback((habitId: string, isoDate: string) => {
    const mode = activeModeRef.current;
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
        const nextHabit: Habit = {
          ...habit,
          completedDates: nextMap,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...nextHabit,
          streakDays: calculateHabitStreak(nextHabit),
        };
      });
      void repository.saveHabits(mode, updated);
      return updated;
    });
  }, []);

  const toggleHabitToday = useCallback(
    (habitId: string) => {
      toggleHabitForDate(habitId, getTodayIsoDate());
    },
    [toggleHabitForDate]
  );

  // --- Goals CRUD ---
  const addGoal = useCallback((input: NewGoalInput) => {
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle) return;

    const mode = activeModeRef.current;
    const timestamp = new Date().toISOString();
    const isChecklist = input.type === 'checklist';
    const steps = isChecklist ? (input.steps ?? []) : undefined;
    const completedSteps = steps ? steps.filter((step) => step.isCompleted).length : 0;

    const targetValue = isChecklist ? steps?.length ?? 0 : Math.max(0, input.targetValue ?? 0);
    const currentValue = isChecklist ? completedSteps : Math.max(0, input.currentValue ?? 0);
    const unit = isChecklist ? 'steps' : (input.unit ?? '').trim();

    const baseGoal: Goal = {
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

    const newGoal: Goal = {
      ...baseGoal,
      healthStatus: deriveGoalHealthStatus(baseGoal),
    };

    setGoals((prev) => {
      const updated = [...prev, newGoal];
      void repository.saveGoals(mode, updated);
      return updated;
    });
  }, []);

  const deleteGoal = useCallback((goalId: string) => {
    const mode = activeModeRef.current;
    setGoals((prev) => {
      const updated = prev.filter((goal) => goal.id !== goalId);
      void repository.saveGoals(mode, updated);
      return updated;
    });
    setGoalLogs((prev) => {
      const updated = prev.filter((log) => log.goalId !== goalId);
      void repository.saveGoalLogs(mode, updated);
      return updated;
    });
    setSelectedGoalId((prev) => (prev === goalId ? null : prev));
  }, []);

  const addGoalLog = useCallback((goalId: string, amount: number, dateIso: string) => {
    if (amount <= 0) return;
    const mode = activeModeRef.current;
    const dateKey = dateIso.slice(0, 10);
    const newLog: GoalLog = {
      id: `log-${Date.now()}`,
      goalId,
      amount,
      date: dateKey,
    };

    setGoalLogs((prev) => {
      const updated = [newLog, ...prev].sort((a, b) => (a.date < b.date ? 1 : -1));
      void repository.saveGoalLogs(mode, updated);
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
      void repository.saveGoals(mode, updated);
      return updated;
    });
  }, []);

  const toggleGoalStep = useCallback((goalId: string, stepId: string) => {
    const mode = activeModeRef.current;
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
      void repository.saveGoals(mode, updated);
      return updated;
    });
  }, []);

  // --- Tasks CRUD ---
  const addTask = useCallback((input: NewTaskInput) => {
    const trimmedTitle = input.title.trim();
    if (!trimmedTitle) return;
    const mode = activeModeRef.current;
    const timestamp = new Date().toISOString();
    const newTask: Task = {
      id: `task-${Date.now()}`,
      title: trimmedTitle,
      notes: input.notes?.trim() || undefined,
      priority: input.priority ?? 'medium',
      status: 'todo',
      dueDate: input.dueDate,
      goalId: input.goalId ?? null,
      planId: input.planId ?? null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    setTasks((prev) => {
      const updated = [newTask, ...prev];
      void repository.saveTasks(mode, updated);
      return updated;
    });
  }, []);

  const toggleTask = useCallback((taskId: string) => {
    const mode = activeModeRef.current;
    const timestamp = new Date().toISOString();
    setTasks((prev) => {
      const updated = prev.map((task) => {
        if (task.id !== taskId) return task;
        const nextDone = task.status !== 'done';
        return {
          ...task,
          status: nextDone ? ('done' as const) : ('todo' as const),
          completedAt: nextDone ? timestamp : undefined,
          updatedAt: timestamp,
        };
      });
      void repository.saveTasks(mode, updated);
      return updated;
    });
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    const mode = activeModeRef.current;
    setTasks((prev) => {
      const updated = prev.filter((task) => task.id !== taskId);
      void repository.saveTasks(mode, updated);
      return updated;
    });
  }, []);

  // --- Mood ---
  const setTodayMood = useCallback((mood: MoodOption) => {
    const mode = activeModeRef.current;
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

      void repository.saveMoods(mode, updated);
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
      dataMode,
      switchDataMode,
      resetDemoData,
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
      updateHabit,
      deleteHabit,
      toggleHabitToday,
      toggleHabitForDate,
      addGoal,
      deleteGoal,
      addGoalLog,
      toggleGoalStep,
      addTask,
      toggleTask,
      deleteTask,
      setTodayMood,
      progressSummary,
      isLoading,
    }),
    [
      dataMode,
      switchDataMode,
      resetDemoData,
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
      updateHabit,
      deleteHabit,
      toggleHabitToday,
      toggleHabitForDate,
      addGoal,
      deleteGoal,
      addGoalLog,
      toggleGoalStep,
      addTask,
      toggleTask,
      deleteTask,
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
