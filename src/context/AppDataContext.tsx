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

import {
  exportDataToExcel,
  importDataFromExcel,
  type ExcelExportResult,
  type ExcelImportSummary,
} from '@/services/excelService';
import {
  cancelHabitReminder,
  ensureNotificationPermissions,
  scheduleHabitReminder,
  syncHabitReminders,
} from '@/services/notificationService';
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
  isGoalCompleted,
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

export type ImportStrategy = 'replace' | 'merge';

export interface GoalCelebrationEvent {
  id: string;
  title: string;
  nonce: number;
}

export interface AppDataContextValue {
  dataMode: DataMode;
  switchDataMode: (mode: DataMode) => Promise<void>;
  resetDemoData: () => Promise<void>;
  exportCurrentData: () => Promise<ExcelExportResult>;
  importIntoCurrentMode: (strategy: ImportStrategy) => Promise<ExcelImportSummary | null>;
  celebration: GoalCelebrationEvent | null;
  dismissCelebration: () => void;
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
  updateHabit: (habitId: string, updates: Partial<Habit>) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitToday: (habitId: string) => void;
  toggleHabitForDate: (habitId: string, isoDate: string) => void;
  addGoal: (input: NewGoalInput) => void;
  updateGoal: (goalId: string, updates: Partial<Goal>) => void;
  deleteGoal: (goalId: string) => void;
  reopenGoal: (goalId: string) => void;
  addGoalLog: (goalId: string, amount: number, dateIso: string) => void;
  deleteGoalLog: (goalId: string, logId: string) => void;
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
  const [celebration, setCelebration] = useState<GoalCelebrationEvent | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const triggerCelebration = useCallback((goal: Goal) => {
    setCelebration({ id: goal.id, title: goal.title, nonce: Date.now() });
  }, []);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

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

      // Initialize local notification permissions & sync only Real-mode habits
      void ensureNotificationPermissions().then((granted) => {
        if (granted && savedMode === 'real') {
          void syncHabitReminders(snapshot.habits);
        }
      });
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

      // Avoid scheduling dummy demo reminders; resync when switching back to real mode.
      if (nextMode === 'real') {
        void syncHabitReminders(snapshot.habits);
      }
    },
    [applySnapshot]
  );

  const resetDemoData = useCallback(async () => {
    const freshDemo = await repository.resetDemoData();
    if (activeModeRef.current === 'demo') {
      applySnapshot(freshDemo);
    }
  }, [applySnapshot]);

  const exportCurrentData = useCallback(async (): Promise<ExcelExportResult> => {
    const snapshot: AppDataSnapshot = {
      goals,
      goalLogs,
      plans,
      tasks,
      meetings,
      habits,
      moods,
    };
    return exportDataToExcel(snapshot, activeModeRef.current);
  }, [goals, goalLogs, plans, tasks, meetings, habits, moods]);

  const importIntoCurrentMode = useCallback(
    async (strategy: ImportStrategy): Promise<ExcelImportSummary | null> => {
      const importResult = await importDataFromExcel();
      if (importResult.canceled) return null;

      const mode = activeModeRef.current;
      const incoming = importResult.snapshot;

      let nextHabits: Habit[];
      let nextGoals: Goal[];
      let nextGoalLogs: GoalLog[];
      let nextMoods: MoodEntry[];
      let nextTasks: Task[];

      if (strategy === 'replace') {
        nextHabits = normalizeHabits(incoming.habits);
        nextGoals = normalizeGoals(incoming.goals);
        nextGoalLogs = incoming.goalLogs;
        nextMoods = incoming.moods;
        nextTasks = incoming.tasks;
      } else {
        // Merge by ID (Moods by date; habit completion maps & goal activity logs unioned)
        const habitMap = new Map<string, Habit>();
        for (const h of habits) habitMap.set(h.id, h);
        for (const h of incoming.habits) {
          const existing = habitMap.get(h.id);
          habitMap.set(
            h.id,
            existing
              ? {
                  ...existing,
                  ...h,
                  completedDates: { ...existing.completedDates, ...h.completedDates },
                }
              : h
          );
        }
        nextHabits = normalizeHabits([...habitMap.values()]);

        const goalMap = new Map<string, Goal>();
        for (const g of goals) goalMap.set(g.id, g);
        for (const g of incoming.goals) {
          const existing = goalMap.get(g.id);
          if (existing) {
            const mergedLogs: Record<string, HeatmapLevel> = { ...existing.activityLogs };
            for (const [dateKey, lvl] of Object.entries(g.activityLogs ?? {})) {
              mergedLogs[dateKey] = Math.max(mergedLogs[dateKey] ?? 0, lvl) as HeatmapLevel;
            }
            goalMap.set(g.id, { ...existing, ...g, activityLogs: mergedLogs });
          } else {
            goalMap.set(g.id, g);
          }
        }
        nextGoals = normalizeGoals([...goalMap.values()]);

        const goalLogMap = new Map<string, GoalLog>();
        for (const l of goalLogs) goalLogMap.set(l.id, l);
        for (const l of incoming.goalLogs) goalLogMap.set(l.id, l);
        nextGoalLogs = [...goalLogMap.values()].sort((a, b) => (a.date < b.date ? 1 : -1));

        const moodMap = new Map<string, MoodEntry>();
        for (const m of moods) moodMap.set(m.date.slice(0, 10), m);
        for (const m of incoming.moods) moodMap.set(m.date.slice(0, 10), m);
        nextMoods = [...moodMap.values()].sort((a, b) => (a.date < b.date ? -1 : 1));

        const taskMap = new Map<string, Task>();
        for (const t of tasks) taskMap.set(t.id, t);
        for (const t of incoming.tasks) taskMap.set(t.id, t);
        nextTasks = [...taskMap.values()];
      }

      await Promise.all([
        repository.saveHabits(mode, nextHabits),
        repository.saveGoals(mode, nextGoals),
        repository.saveGoalLogs(mode, nextGoalLogs),
        repository.saveMoods(mode, nextMoods),
        repository.saveTasks(mode, nextTasks),
      ]);

      applySnapshot({
        habits: nextHabits,
        goals: nextGoals,
        goalLogs: nextGoalLogs,
        moods: nextMoods,
        tasks: nextTasks,
        plans: [],
        meetings: [],
      });

      return importResult.summary;
    },
    [habits, goals, goalLogs, moods, tasks, applySnapshot]
  );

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

    if (mode === 'real') {
      void scheduleHabitReminder(newHabit);
    }
  }, []);

  const updateHabit = useCallback(
    (habitId: string, updates: Partial<Habit>) => {
      const mode = activeModeRef.current;
      let updatedHabitRef: Habit | null = null;
      setHabits((prev) => {
        const updated = prev.map((habit) => {
          if (habit.id !== habitId) return habit;
          const nextTitle =
            typeof updates.title === 'string' && updates.title.trim().length > 0
              ? updates.title.trim()
              : habit.title;
          const nextShortTitle =
            updates.shortTitle !== undefined
              ? updates.shortTitle
              : nextTitle.length > 12
                ? `${nextTitle.slice(0, 11).trim()}…`
                : nextTitle;
          const nextHabit: Habit = {
            ...habit,
            ...updates,
            id: habit.id,
            createdAt: habit.createdAt,
            title: nextTitle,
            shortTitle: nextShortTitle,
            updatedAt: new Date().toISOString(),
          };
          const normalized = {
            ...nextHabit,
            streakDays: calculateHabitStreak(nextHabit),
          };
          updatedHabitRef = normalized;
          return normalized;
        });
        void repository.saveHabits(mode, updated);
        return updated;
      });

      if (mode === 'real' && updatedHabitRef) {
        void scheduleHabitReminder(updatedHabitRef);
      }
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
    void cancelHabitReminder(habitId);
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

  const updateGoal = useCallback((goalId: string, updates: Partial<Goal>) => {
    const mode = activeModeRef.current;
    const todayKey = getTodayIsoDate();
    setGoals((prev) => {
      const updated = prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        const nextTitle =
          typeof updates.title === 'string' && updates.title.trim().length > 0
            ? updates.title.trim()
            : goal.title;
        const nextDeadline = updates.deadline ?? updates.targetDate ?? goal.deadline ?? goal.targetDate;
        const nextType = updates.type ?? goal.type;
        const isChecklist = nextType === 'checklist';
        const nextSteps = isChecklist ? (updates.steps ?? goal.steps ?? []) : undefined;
        const nextUnit = isChecklist ? 'steps' : (updates.unit ?? goal.unit ?? goal.unitLabel ?? '').trim();

        const nextTarget = Math.max(
          0,
          isChecklist
            ? nextSteps?.length ?? 0
            : updates.targetValue ?? goal.targetValue ?? 0
        );
        const rawCurrent = Math.max(
          0,
          isChecklist
            ? nextSteps?.filter((step) => step.isCompleted).length ?? 0
            : updates.currentValue ?? goal.currentValue ?? 0
        );
        const nextCurrent =
          !isChecklist && nextTarget > 0 ? Math.min(nextTarget, rawCurrent) : rawCurrent;
        const completedNow = isChecklist
          ? Boolean(nextSteps && nextSteps.length > 0 && nextCurrent >= nextSteps.length)
          : nextTarget > 0 && nextCurrent >= nextTarget;

        const nextGoal: Goal = {
          ...goal,
          ...updates,
          id: goal.id,
          createdAt: goal.createdAt,
          title: nextTitle,
          shortTitle:
            updates.shortTitle !== undefined
              ? updates.shortTitle
              : nextTitle.length > 14
                ? `${nextTitle.slice(0, 13).trim()}…`
                : nextTitle,
          type: nextType,
          deadline: nextDeadline,
          targetDate: nextDeadline,
          dueLabel: nextDeadline ? formatDisplayDate(nextDeadline) : goal.dueLabel,
          currentValue: nextCurrent,
          targetValue: nextTarget,
          unit: nextUnit || undefined,
          unitLabel: nextUnit || (isChecklist ? 'steps' : 'units'),
          paceUnitLabel: nextUnit || (isChecklist ? 'steps' : undefined),
          steps: nextSteps,
          isCompleted: completedNow,
          completedAt: completedNow ? (goal.completedAt ?? todayKey) : undefined,
          status: completedNow ? 'completed' : 'active',
          updatedAt: new Date().toISOString(),
        };

        return {
          ...nextGoal,
          healthStatus: completedNow ? 'on_track' : deriveGoalHealthStatus(nextGoal),
        };
      });
      void repository.saveGoals(mode, updated);
      return updated;
    });
  }, []);

  const reopenGoal = useCallback((goalId: string) => {
    const mode = activeModeRef.current;
    setGoals((prev) => {
      const updated = prev.map((goal) => {
        if (goal.id !== goalId) return goal;
        const nextGoal: Goal = {
          ...goal,
          isCompleted: false,
          completedAt: undefined,
          status: 'active',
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

  const addGoalLog = useCallback(
    (goalId: string, amount: number, dateIso: string) => {
      if (amount <= 0) return;
      const targetGoal = goals.find((item) => item.id === goalId);
      if (!targetGoal || isGoalCompleted(targetGoal)) return;

      const mode = activeModeRef.current;
      const dateKey = dateIso.slice(0, 10);
      const todayKey = getTodayIsoDate();
      const currentVal = targetGoal.currentValue ?? 0;
      const targetVal = targetGoal.targetValue ?? 0;
      const rawNext = Number((currentVal + amount).toFixed(1));
      const clampedNext = targetVal > 0 ? Math.min(targetVal, rawNext) : rawNext;
      const effectiveDelta = Number((clampedNext - currentVal).toFixed(1));
      if (effectiveDelta <= 0) return;

      const justCompleted = targetVal > 0 && clampedNext >= targetVal;

      const newLog: GoalLog = {
        id: `log-${Date.now()}`,
        goalId,
        amount: effectiveDelta,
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
          const nextLevel = logIntensityLevel(effectiveDelta, goal.targetValue);
          const existingLevel = goal.activityLogs?.[dateKey] ?? 0;
          const mergedLevel = Math.max(existingLevel, nextLevel) as HeatmapLevel;

          const nextGoal: Goal = {
            ...goal,
            currentValue: clampedNext,
            isCompleted: justCompleted ? true : goal.isCompleted,
            completedAt: justCompleted ? (goal.completedAt ?? todayKey) : goal.completedAt,
            status: justCompleted ? 'completed' : 'active',
            activityLogs: {
              ...goal.activityLogs,
              [dateKey]: mergedLevel,
            },
            updatedAt: new Date().toISOString(),
          };
          return {
            ...nextGoal,
            healthStatus: justCompleted ? 'on_track' : deriveGoalHealthStatus(nextGoal),
          };
        });
        void repository.saveGoals(mode, updated);
        return updated;
      });

      if (justCompleted) {
        triggerCelebration(targetGoal);
      }
    },
    [goals, triggerCelebration]
  );

  const deleteGoalLog = useCallback(
    (goalId: string, logId: string) => {
      const mode = activeModeRef.current;
      const targetLog = goalLogs.find((log) => log.id === logId && log.goalId === goalId);
      if (!targetLog) return;

      const remainingLogs = goalLogs.filter((log) => log.id !== logId);
      setGoalLogs(remainingLogs);
      void repository.saveGoalLogs(mode, remainingLogs);

      setGoals((prev) => {
        const updated = prev.map((goal) => {
          if (goal.id !== goalId) return goal;
          const nextCurrent = Math.max(
            0,
            Number(((goal.currentValue ?? 0) - targetLog.amount).toFixed(1))
          );
          const targetVal = goal.targetValue ?? 0;
          const stillCompleted = targetVal > 0 && nextCurrent >= targetVal;

          const logsOnSameDate = remainingLogs.filter(
            (log) => log.goalId === goalId && log.date === targetLog.date
          );
          const nextActivityLogs: Record<string, HeatmapLevel> = { ...goal.activityLogs };
          if (logsOnSameDate.length === 0) {
            delete nextActivityLogs[targetLog.date];
          } else {
            const totalForDate = logsOnSameDate.reduce((sum, log) => sum + log.amount, 0);
            nextActivityLogs[targetLog.date] = logIntensityLevel(totalForDate, goal.targetValue);
          }

          const nextGoal: Goal = {
            ...goal,
            currentValue: nextCurrent,
            isCompleted: stillCompleted,
            completedAt: stillCompleted ? goal.completedAt : undefined,
            status: stillCompleted ? 'completed' : 'active',
            activityLogs: nextActivityLogs,
            updatedAt: new Date().toISOString(),
          };
          return {
            ...nextGoal,
            healthStatus: stillCompleted ? 'on_track' : deriveGoalHealthStatus(nextGoal),
          };
        });
        void repository.saveGoals(mode, updated);
        return updated;
      });
    },
    [goalLogs]
  );

  const toggleGoalStep = useCallback(
    (goalId: string, stepId: string) => {
      const mode = activeModeRef.current;
      const todayKey = getTodayIsoDate();
      let completedGoalToCelebrate: Goal | null = null;

      setGoals((prev) => {
        const updated = prev.map((goal) => {
          if (goal.id !== goalId || !goal.steps) return goal;
          const wasCompleted = isGoalCompleted(goal);
          const nextSteps = goal.steps.map((step) =>
            step.id === stepId ? { ...step, isCompleted: !step.isCompleted } : step
          );
          const completedCount = nextSteps.filter((step) => step.isCompleted).length;
          const isNowCompleted = nextSteps.length > 0 && completedCount === nextSteps.length;

          if (!wasCompleted && isNowCompleted) {
            completedGoalToCelebrate = goal;
          }

          const nextGoal: Goal = {
            ...goal,
            steps: nextSteps,
            currentValue: completedCount,
            targetValue: nextSteps.length,
            isCompleted: isNowCompleted,
            completedAt: isNowCompleted ? (goal.completedAt ?? todayKey) : undefined,
            status: isNowCompleted ? 'completed' : 'active',
            activityLogs: {
              ...goal.activityLogs,
              [todayKey]: Math.max(goal.activityLogs?.[todayKey] ?? 0, 2) as HeatmapLevel,
            },
            updatedAt: new Date().toISOString(),
          };
          return {
            ...nextGoal,
            healthStatus: isNowCompleted ? 'on_track' : deriveGoalHealthStatus(nextGoal),
          };
        });
        void repository.saveGoals(mode, updated);
        return updated;
      });

      if (completedGoalToCelebrate) {
        triggerCelebration(completedGoalToCelebrate);
      }
    },
    [triggerCelebration]
  );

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
      exportCurrentData,
      importIntoCurrentMode,
      celebration,
      dismissCelebration,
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
      updateGoal,
      deleteGoal,
      reopenGoal,
      addGoalLog,
      deleteGoalLog,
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
      exportCurrentData,
      importIntoCurrentMode,
      celebration,
      dismissCelebration,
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
      updateGoal,
      deleteGoal,
      reopenGoal,
      addGoalLog,
      deleteGoalLog,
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
