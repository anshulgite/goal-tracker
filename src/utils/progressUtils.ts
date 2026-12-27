/**
 * Pure progress and analytics calculation helpers.
 * Rule: Never compute progress percentages or streaks directly inside screen files.
 */

import type { Goal, GoalHealthStatus, Habit, Meeting, Plan, ProgressSummary, Task } from '@/types';
import { getRecentIsoDates, getTodayIsoDate } from '@/utils/dateUtils';

export interface CalculateProgressInput {
  goals: Goal[];
  plans: Plan[];
  tasks: Task[];
  meetings: Meeting[];
  goalId: string | null; // null = All Goals combined
}

export function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getGoalCardPercent(goal: Goal): number {
  if (
    typeof goal.currentValue === 'number' &&
    typeof goal.targetValue === 'number' &&
    goal.targetValue > 0
  ) {
    return clampPercent((goal.currentValue / goal.targetValue) * 100);
  }
  return 0;
}

export function getGoalHealthLabel(status?: GoalHealthStatus): string {
  switch (status) {
    case 'on_track':
      return 'On track';
    case 'at_risk':
      return 'At risk';
    case 'behind':
      return 'Behind';
    default:
      return 'On track';
  }
}

export function getGoalSummaryText(goal: Goal): string {
  const hasProgress =
    typeof goal.currentValue === 'number' &&
    typeof goal.targetValue === 'number' &&
    Boolean(goal.unitLabel);

  const progressPart = hasProgress
    ? `${goal.currentValue} of ${goal.targetValue} ${goal.unitLabel}`
    : '';

  const duePart = goal.dueLabel ? `due ${goal.dueLabel}` : '';

  if (progressPart && duePart) {
    return `${progressPart} · ${duePart}`;
  }
  return progressPart || duePart;
}

export function isHabitCompletedOnDate(habit: Habit, isoDate: string): boolean {
  return Boolean(habit.completedDates[isoDate]);
}

export function getHabitLast7Days(
  habit: Habit,
  endDate: Date = new Date()
): readonly [boolean, boolean, boolean, boolean, boolean, boolean, boolean] {
  const dates = getRecentIsoDates(7, endDate);
  return [
    Boolean(habit.completedDates[dates[0]]),
    Boolean(habit.completedDates[dates[1]]),
    Boolean(habit.completedDates[dates[2]]),
    Boolean(habit.completedDates[dates[3]]),
    Boolean(habit.completedDates[dates[4]]),
    Boolean(habit.completedDates[dates[5]]),
    Boolean(habit.completedDates[dates[6]]),
  ];
}

export function countCompletedHabitsToday(
  habits: Habit[],
  todayIso: string = getTodayIsoDate()
): number {
  return habits.filter((habit) => Boolean(habit.completedDates[todayIso])).length;
}

export function getBestHabitStreak(habits: Habit[]): number {
  if (habits.length === 0) return 0;
  return Math.max(...habits.map((habit) => habit.streakDays));
}

export function calculateGoalProgress(goalId: string, tasks: Task[]): number {
  const scoped = tasks.filter((task) => task.goalId === goalId);
  if (scoped.length === 0) return 0;
  const done = scoped.filter((task) => task.status === 'done').length;
  return clampPercent((done / scoped.length) * 100);
}

export function calculateOverallProgress(_goals: Goal[], tasks: Task[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((task) => task.status === 'done').length;
  return clampPercent((done / tasks.length) * 100);
}

export function calculateProgressSummary(input: CalculateProgressInput): ProgressSummary {
  const scopedTasks =
    input.goalId === null
      ? input.tasks
      : input.tasks.filter((task) => task.goalId === input.goalId);

  const scopedPlans =
    input.goalId === null
      ? input.plans
      : input.plans.filter((plan) => plan.goalId === input.goalId);

  const completedTasks = scopedTasks.filter((task) => task.status === 'done').length;
  const completedPlans = scopedPlans.filter((plan) => plan.status === 'completed').length;

  return {
    goalId: input.goalId,
    progressPercent:
      scopedTasks.length > 0 ? clampPercent((completedTasks / scopedTasks.length) * 100) : 0,
    totalGoals: input.goalId === null ? input.goals.length : undefined,
    activeGoals:
      input.goalId === null
        ? input.goals.filter((goal) => goal.status === 'active').length
        : undefined,
    totalPlans: scopedPlans.length,
    completedPlans,
    totalTasks: scopedTasks.length,
    completedTasks,
    overdueTasks: 0,
    dueTodayTasks: 0,
    upcomingMeetingsCount: 0,
  };
}
