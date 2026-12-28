/**
 * Isolated Demo / Preview seed dataset.
 * Only loaded when `dataMode === 'demo'` and the demo namespace is empty
 * (or when the user explicitly resets Demo data).
 * Real mode NEVER reads from this file.
 */

import type { AppDataSnapshot, Goal, GoalLog, Habit, MoodEntry, MoodOption } from '@/types';
import { toIsoDate } from '@/utils/dateUtils';

const INITIAL_TIMESTAMP = '2026-12-27T08:00:00.000Z';
const SEED_YEAR = 2026;
const SEED_MONTH_INDEX = 11; // December (0-indexed)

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

const DEMO_HABITS: readonly Habit[] = [
  {
    id: 'habit-wake',
    title: 'Wake by 6',
    shortTitle: 'Wake by 6',
    subtitle: 'Morning routine',
    showOnToday: false,
    repeatDays: [0, 1, 2, 3, 4, 5],
    reminderTime: '06:00 AM',
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 3, 5, 6, 8, 9, 10, 12, 14, 15, 16, 17, 19, 20, 23, 24, 25, 26]
    ),
    streakDays: 0,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-exercise',
    title: 'Exercise',
    shortTitle: 'Exercise',
    subtitle: '30 minutes',
    showOnToday: true,
    repeatDays: [0, 1, 2, 3, 4, 5],
    reminderTime: '07:00 AM',
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 4, 5, 6, 8, 9, 11, 12, 13, 15, 16, 17, 18, 20, 21, 22, 24, 25, 27]
    ),
    streakDays: 0,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-study',
    title: 'Study',
    shortTitle: 'Study',
    subtitle: '1 hour',
    showOnToday: true,
    repeatDays: [0, 1, 2, 3, 4],
    reminderTime: '08:00 PM',
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 3, 4, 5, 7, 8, 9, 10, 12, 14, 15, 16, 18, 19, 21, 22, 23, 25, 26]
    ),
    streakDays: 0,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-no-junk',
    title: 'No junk',
    shortTitle: 'No junk',
    subtitle: 'Clean eating',
    showOnToday: false,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 3, 4, 6, 7, 9, 10, 11, 13, 14, 15, 16, 17, 19, 20, 21, 22, 24, 25, 26, 27]
    ),
    streakDays: 0,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-read',
    title: 'Read',
    shortTitle: 'Read',
    subtitle: '20 minutes',
    showOnToday: true,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '09:30 PM',
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 3, 4, 5, 7, 8, 9, 11, 12, 14, 15, 16, 17, 19, 20, 21, 22, 23, 25, 26]
    ),
    streakDays: 0,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-water',
    title: 'Drink water',
    shortTitle: 'Water',
    subtitle: '2-3 litres',
    showOnToday: true,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '09:00 AM',
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        21, 22, 23, 24, 26, 27,
      ]
    ),
    streakDays: 0,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
  {
    id: 'habit-sleep',
    title: 'Sleep by 11',
    shortTitle: 'Sleep by 11',
    subtitle: 'Rest & recovery',
    showOnToday: false,
    repeatDays: [0, 1, 2, 3, 4, 5, 6],
    reminderTime: '10:30 PM',
    completedDates: buildMonthCompletionMap(
      SEED_YEAR,
      SEED_MONTH_INDEX,
      [1, 2, 4, 5, 7, 8, 10, 11, 12, 13, 15, 16, 17, 18, 20, 21, 22, 23, 25, 26, 27]
    ),
    streakDays: 0,
    createdAt: INITIAL_TIMESTAMP,
    updatedAt: INITIAL_TIMESTAMP,
  },
];

const DEMO_GOALS: readonly Goal[] = [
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

const DEMO_GOAL_LOGS: readonly GoalLog[] = [
  { id: 'log-run-1', goalId: 'goal-run', amount: 5, date: '2026-12-26' },
  { id: 'log-run-2', goalId: 'goal-run', amount: 3, date: '2026-12-23' },
  { id: 'log-run-3', goalId: 'goal-run', amount: 6, date: '2026-12-20' },
  { id: 'log-books-1', goalId: 'goal-books', amount: 1, date: '2026-12-25' },
  { id: 'log-books-2', goalId: 'goal-books', amount: 1, date: '2026-12-14' },
];

const DEMO_DECEMBER_MOODS: readonly MoodOption[] = [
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

const DEMO_MOODS: readonly MoodEntry[] = DEMO_DECEMBER_MOODS.map((mood, index) => {
  const date = toIsoDate(SEED_YEAR, SEED_MONTH_INDEX, index + 1);
  return {
    id: `mood-${date}`,
    date,
    mood,
    updatedAt: INITIAL_TIMESTAMP,
  };
});

export function createEmptySnapshot(): AppDataSnapshot {
  return {
    goals: [],
    goalLogs: [],
    plans: [],
    tasks: [],
    meetings: [],
    habits: [],
    moods: [],
  };
}

export function createDemoSeedSnapshot(): AppDataSnapshot {
  return {
    goals: DEMO_GOALS.map((goal) => ({
      ...goal,
      steps: goal.steps?.map((step) => ({ ...step })),
      activityLogs: goal.activityLogs ? { ...goal.activityLogs } : {},
    })),
    goalLogs: DEMO_GOAL_LOGS.map((log) => ({ ...log })),
    plans: [],
    tasks: [],
    meetings: [],
    habits: DEMO_HABITS.map((habit) => ({
      ...habit,
      repeatDays: habit.repeatDays ? [...habit.repeatDays] : undefined,
      completedDates: { ...habit.completedDates },
    })),
    moods: DEMO_MOODS.map((entry) => ({ ...entry })),
  };
}
