/**
 * Pure progress, KPI, heatmap, and pace-projection helpers.
 * Rule: Never compute progress percentages, streaks, or projections inside screen files.
 */

import type {
  Goal,
  GoalHealthStatus,
  GoalStep,
  GoalType,
  Habit,
  HeatmapLevel,
  HeatmapRow,
  Meeting,
  Plan,
  ProgressSummary,
  StatMetric,
  StatsRange,
  Task,
} from '@/types';
import {
  formatDisplayDate,
  getDaysBetweenIsoDates,
  getRecentIsoDates,
  getTodayIsoDate,
  toIsoDate,
} from '@/utils/dateUtils';

export interface GoalPaceDraft {
  type: GoalType;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  steps?: readonly GoalStep[];
  startDate: string; // 'YYYY-MM-DD'
  deadline: string; // 'YYYY-MM-DD'
}

export function calculateGoalPaceSummary(draft: GoalPaceDraft): string {
  const days = getDaysBetweenIsoDates(draft.startDate, draft.deadline);
  if (days < 0) {
    return 'Deadline should be on or after the start date';
  }

  const effectiveDays = Math.max(days, 1);
  const weeks = Math.max(effectiveDays / 7, 1);

  if (draft.type === 'checklist') {
    const stepCount = draft.steps?.length ?? 0;
    if (stepCount === 0) {
      return 'Add steps to see your suggested pace';
    }
    const remainingSteps = draft.steps
      ? draft.steps.filter((step) => !step.isCompleted).length
      : stepCount;
    if (remainingSteps === 0) {
      return 'All steps already completed!';
    }
    const everyDays = Math.max(1, Math.round(effectiveDays / remainingSteps));
    const unit = remainingSteps === 1 ? 'step' : 'steps';
    return `${remainingSteps} ${unit}, about one every ${everyDays} ${everyDays === 1 ? 'day' : 'days'}`;
  }

  const target = draft.targetValue ?? 0;
  const done = draft.currentValue ?? 0;
  const unit = (draft.unit ?? '').trim();

  if (target <= 0) {
    return 'Enter a target to see your suggested pace';
  }

  const remaining = target - done;
  if (remaining <= 0) {
    return 'Target already reached!';
  }

  const perWeek = remaining / weeks;

  if (draft.type === 'count') {
    const rounded = Math.max(1, Math.round(perWeek));
    return unit ? `About ${rounded} a week (${unit})` : `About ${rounded} a week`;
  }

  // amount
  const formatted = perWeek.toFixed(1);
  return unit
    ? `About ${formatted} ${unit} a week gets you there`
    : `About ${formatted} a week gets you there`;
}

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

function toHeatmapLevel(ratio: number): HeatmapLevel {
  if (ratio <= 0) return 0;
  if (ratio < 0.25) return 1;
  if (ratio < 0.5) return 2;
  if (ratio < 0.8) return 3;
  return 4;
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

export interface GoalMilestoneChip {
  percent: number;
  value: number;
  label: string;
  reached: boolean;
}

export function getGoalMilestones(goal: Goal): GoalMilestoneChip[] {
  const target = goal.targetValue ?? 0;
  const current = goal.currentValue ?? 0;
  const unit = (goal.unit ?? goal.unitLabel ?? '').trim();
  const fractions = [25, 50, 75, 100] as const;

  return fractions.map((percent) => {
    const raw = (target * percent) / 100;
    const value = Number.isInteger(raw) ? raw : Number(raw.toFixed(1));
    const label = unit ? `${value} ${unit}` : String(value);
    return { percent, value, label, reached: target > 0 && current >= value };
  });
}

export function getExpectedProgressPercent(goal: Goal, today: Date = new Date()): number {
  const startIso = goal.startDate;
  const endIso = goal.deadline ?? goal.targetDate;
  if (!startIso || !endIso) return 0;

  const totalDays = getDaysBetweenIsoDates(startIso, endIso);
  if (totalDays <= 0) return 100;

  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());
  const elapsedDays = getDaysBetweenIsoDates(startIso, todayIso);
  return clampPercent((elapsedDays / totalDays) * 100);
}

export function getGoalDueSubtitle(goal: Goal, today: Date = new Date()): string {
  const dueText =
    goal.dueLabel ?? (goal.deadline || goal.targetDate ? formatDisplayDate(goal.deadline ?? goal.targetDate) : '');
  const endIso = goal.deadline ?? goal.targetDate;
  if (!endIso) return dueText ? `Due ${dueText}` : '';

  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());
  const daysLeft = getDaysBetweenIsoDates(todayIso, endIso);

  if (daysLeft > 1) return dueText ? `Due ${dueText} · ${daysLeft} days left` : `${daysLeft} days left`;
  if (daysLeft === 1) return dueText ? `Due ${dueText} · 1 day left` : '1 day left';
  if (daysLeft === 0) return dueText ? `Due ${dueText} · Today` : 'Due today';
  const overdue = Math.abs(daysLeft);
  return dueText ? `Due ${dueText} · ${overdue}d overdue` : `${overdue}d overdue`;
}

export interface GoalPaceCallout {
  headline: string;
  subtext: string;
}

export function getGoalPaceCallout(goal: Goal, today: Date = new Date()): GoalPaceCallout {
  const current = goal.currentValue ?? 0;
  const target = goal.targetValue ?? 0;
  const remaining = Math.max(target - current, 0);
  const unit = (goal.unit ?? goal.unitLabel ?? 'units').trim();
  const endIso = goal.deadline ?? goal.targetDate;

  if (target > 0 && remaining === 0) {
    return {
      headline: 'Goal completed!',
      subtext: 'You reached your full target ahead of schedule.',
    };
  }

  if (!endIso) {
    return {
      headline: `${remaining} ${unit} left to reach your target`,
      subtext: 'Set a deadline to track your weekly pace.',
    };
  }

  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());
  const daysLeft = Math.max(getDaysBetweenIsoDates(todayIso, endIso), 1);
  const weeksLeft = Math.max(daysLeft / 7, 1);

  if (goal.type === 'checklist') {
    const everyDays = Math.max(1, Math.round(daysLeft / Math.max(remaining, 1)));
    return {
      headline: `Finish 1 step every ${everyDays} ${everyDays === 1 ? 'day' : 'days'}`,
      subtext: `${remaining} ${remaining === 1 ? 'step' : 'steps'} remaining before ${formatDisplayDate(endIso)}.`,
    };
  }

  const neededPerWeek = remaining / weeksLeft;
  const isRunGoal = /run/i.test(goal.title);
  const neededFormatted =
    goal.type === 'count' ? String(Math.max(1, Math.round(neededPerWeek))) : neededPerWeek.toFixed(1);

  const headline = isRunGoal
    ? `Run ${neededFormatted} ${unit} a week to finish on time`
    : `Log ${neededFormatted} ${unit} a week to finish on time`;

  const startIso = goal.startDate;
  const elapsedDays = startIso ? Math.max(getDaysBetweenIsoDates(startIso, todayIso), 1) : 30;
  const currentRatePerDay = current > 0 ? current / elapsedDays : 0;

  if (currentRatePerDay > 0) {
    const projectedDays = Math.ceil(remaining / currentRatePerDay);
    const projectedIso = toIsoDate(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() + projectedDays
    );
    return {
      headline,
      subtext: `At your current pace you finish on ${formatDisplayDate(projectedIso)}.`,
    };
  }

  return {
    headline,
    subtext: `Log your first session to see your projected finish date.`,
  };
}

export function getGoalLogPresets(goal: Goal): readonly [number, number, number] {
  const unit = (goal.unit ?? goal.unitLabel ?? '').toLowerCase();
  if (unit === 'km' || unit === 'mi') return [2, 5, 10];
  if (goal.type === 'amount') return [5, 10, 20];
  return [1, 2, 3];
}

export function getGoalLogCtaLabel(goal: Goal): string {
  if (/run/i.test(goal.title)) return '+ Log a run';
  if (/read/i.test(goal.title)) return '+ Log reading';
  return '+ Log progress';
}

export function getGoalLogPrompt(goal: Goal): string {
  if (/run/i.test(goal.title)) return 'How far did you run?';
  if (/read/i.test(goal.title)) return 'How much did you read?';
  return 'Log progress';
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

export function getGoalStatsRowLabel(goal: Goal): string {
  const label = goal.shortTitle ?? goal.title;
  const current = goal.currentValue ?? 0;
  const target = goal.targetValue ?? 0;
  if (goal.unitLabel === 'km') {
    return `${label.replace(/\s+\d+\s*km$/i, '')} · ${current}/${target} km`;
  }
  return `${label} · ${current}/${target}`;
}

export function getGoalPaceProjection(goal: Goal, today: Date = new Date()): string {
  const current = goal.currentValue ?? 0;
  const target = goal.targetValue ?? 0;
  const remaining = Math.max(target - current, 0);
  const dueText = goal.dueLabel ?? (goal.targetDate ? formatDisplayDate(goal.targetDate) : '');

  if (remaining === 0) {
    return dueText ? `Target reached ahead of ${dueText}` : 'Target reached';
  }

  if (!goal.targetDate) {
    return `${remaining} ${goal.unitLabel ?? 'left'} remaining`;
  }

  const targetTime = new Date(`${goal.targetDate}T00:00:00`).getTime();
  const todayTime = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const daysLeft = Math.max(Math.ceil((targetTime - todayTime) / (1000 * 60 * 60 * 24)), 1);
  const weeksLeft = Math.max(daysLeft / 7, 1);
  const monthsLeft = Math.max(daysLeft / 30, 1);

  if (goal.healthStatus === 'at_risk' && goal.unitLabel === 'km') {
    const perWeekNeeded = (remaining / weeksLeft).toFixed(1);
    const currentPacePerDay = current > 0 ? current / 30 : 0.7;
    const projectedDays = Math.ceil(remaining / currentPacePerDay);
    const projectedDate = new Date(todayTime + projectedDays * 24 * 60 * 60 * 1000);
    const projectedIso = toIsoDate(
      projectedDate.getFullYear(),
      projectedDate.getMonth(),
      projectedDate.getDate()
    );
    return `${perWeekNeeded} km a week needed · at this pace ${formatDisplayDate(projectedIso)}`;
  }

  if (daysLeft >= 45 && remaining / monthsLeft <= 3) {
    const perMonth = Math.max(1, Math.round(remaining / monthsLeft));
    const unit = goal.paceUnitLabel ?? (goal.unitLabel ?? 'step');
    return `About ${perMonth} ${unit} a month to finish by ${dueText}`;
  }

  const perWeek = Math.max(1, Math.round(remaining / weeksLeft));
  const unit = goal.paceUnitLabel ?? (goal.unitLabel ?? 'steps');
  return `About ${perWeek} ${unit} a week to finish by ${dueText}`;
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

export function calculateHabitStreak(
  habit: Habit,
  endDate: Date = new Date()
): number {
  const dates = habit.completedDates;
  let streak = 0;

  // Start from today if completed, otherwise allow streak to continue from yesterday.
  const todayIso = toIsoDate(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  let offset = dates[todayIso] ? 0 : 1;

  for (; offset < 366; offset += 1) {
    const checkDate = new Date(
      endDate.getFullYear(),
      endDate.getMonth(),
      endDate.getDate() - offset
    );
    const iso = toIsoDate(checkDate.getFullYear(), checkDate.getMonth(), checkDate.getDate());
    if (!dates[iso]) break;
    streak += 1;
  }

  return streak;
}

export function deriveGoalHealthStatus(
  goal: Goal,
  today: Date = new Date()
): GoalHealthStatus {
  const actual = getGoalCardPercent(goal);
  if (actual >= 100) return 'on_track';
  const expected = getExpectedProgressPercent(goal, today);
  if (expected <= 0) return 'on_track';
  if (actual + 5 >= expected) return 'on_track';
  if (actual + 20 >= expected) return 'at_risk';
  return 'behind';
}

export function getBestHabitStreak(
  habits: readonly Habit[],
  endDate: Date = new Date()
): number {
  if (habits.length === 0) return 0;
  return Math.max(...habits.map((habit) => calculateHabitStreak(habit, endDate)));
}

function getDateWindow(range: StatsRange, endDate: Date = new Date()): string[] {
  if (range === 'week') return getRecentIsoDates(7, endDate);
  if (range === 'month') return getRecentIsoDates(28, endDate);
  return getRecentIsoDates(168, endDate);
}

function getTrailingCompletionRatio(habit: Habit, endIso: string, windowSize: number): number {
  const [y, m, d] = endIso.split('-').map(Number);
  const endDate = new Date(y, m - 1, d);
  const trailing = getRecentIsoDates(windowSize, endDate);
  let done = 0;
  for (const date of trailing) {
    if (habit.completedDates[date]) done += 1;
  }
  return done / windowSize;
}

export function getHabitKpiMetrics(
  habits: readonly Habit[],
  range: StatsRange,
  endDate: Date = new Date()
): readonly [StatMetric, StatMetric, StatMetric] {
  const windowDates = getDateWindow(range, endDate);
  const totalSlots = habits.length * windowDates.length;
  let completedSlots = 0;
  let activeDays = 0;

  for (const date of windowDates) {
    let anyDone = false;
    for (const habit of habits) {
      if (habit.completedDates[date]) {
        completedSlots += 1;
        anyDone = true;
      }
    }
    if (anyDone) activeDays += 1;
  }

  const completionPct = totalSlots > 0 ? clampPercent((completedSlots / totalSlots) * 100) : 0;
  const bestStreak = getBestHabitStreak([...habits]);

  return [
    { value: `${completionPct}%`, label: 'completed' },
    { value: String(activeDays), label: 'active days' },
    { value: String(bestStreak), label: 'best streak' },
  ];
}

export function getGoalKpiMetrics(
  goals: readonly Goal[],
  range: StatsRange,
  endDate: Date = new Date()
): readonly [StatMetric, StatMetric, StatMetric] {
  const windowDates = getDateWindow(range, endDate);
  const activeGoals = goals.filter((goal) => goal.status === 'active');
  const onTrackCount = activeGoals.filter((goal) => goal.healthStatus === 'on_track').length;

  let daysLogged = 0;
  for (const date of windowDates) {
    const loggedOnDate = activeGoals.some((goal) => (goal.activityLogs?.[date] ?? 0) > 0);
    if (loggedOnDate) daysLogged += 1;
  }

  return [
    { value: String(activeGoals.length), label: 'active goals' },
    { value: String(onTrackCount), label: 'on track' },
    { value: String(daysLogged), label: 'days logged' },
  ];
}

const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

export function buildHeatmapColumns(range: StatsRange, endDate: Date = new Date()): string[] {
  if (range === 'week') {
    return [...WEEKDAY_INITIALS];
  }
  if (range === 'month') {
    const dates = getRecentIsoDates(28, endDate);
    return dates.map((iso) => String(Number(iso.slice(8, 10))));
  }
  const cols: string[] = [];
  for (let week = 1; week <= 24; week += 1) {
    cols.push(week % 4 === 1 ? `W${week}` : '');
  }
  return cols;
}

export function buildHabitHeatmapRows(
  habits: readonly Habit[],
  range: StatsRange,
  endDate: Date = new Date()
): HeatmapRow[] {
  if (range === 'week') {
    const dates = getRecentIsoDates(7, endDate);
    return habits.map((habit) => ({
      id: habit.id,
      label: habit.shortTitle ?? habit.title,
      levels: dates.map((iso) => {
        if (!habit.completedDates[iso]) return 0;
        const ratio = getTrailingCompletionRatio(habit, iso, 4);
        return Math.max(1, toHeatmapLevel(ratio)) as HeatmapLevel;
      }),
    }));
  }

  if (range === 'month') {
    const dates = getRecentIsoDates(28, endDate);
    return habits.map((habit) => ({
      id: habit.id,
      label: habit.shortTitle ?? habit.title,
      levels: dates.map((iso) => {
        if (!habit.completedDates[iso]) return 0;
        const ratio = getTrailingCompletionRatio(habit, iso, 4);
        return Math.max(1, toHeatmapLevel(ratio)) as HeatmapLevel;
      }),
    }));
  }

  // Year view: 24 weekly buckets
  const dates = getRecentIsoDates(168, endDate);
  return habits.map((habit) => {
    const levels: HeatmapLevel[] = [];
    for (let bucket = 0; bucket < 24; bucket += 1) {
      let count = 0;
      for (let d = 0; d < 7; d += 1) {
        if (habit.completedDates[dates[bucket * 7 + d]]) count += 1;
      }
      levels.push(toHeatmapLevel(count / 7));
    }
    return {
      id: habit.id,
      label: habit.shortTitle ?? habit.title,
      levels,
    };
  });
}

export function buildGoalHeatmapRows(
  goals: readonly Goal[],
  range: StatsRange,
  endDate: Date = new Date()
): HeatmapRow[] {
  if (range === 'week' || range === 'month') {
    const dates = getRecentIsoDates(range === 'week' ? 7 : 28, endDate);
    return goals.map((goal) => ({
      id: goal.id,
      label: goal.shortTitle ?? goal.title,
      levels: dates.map((iso) => goal.activityLogs?.[iso] ?? 0),
    }));
  }

  const dates = getRecentIsoDates(168, endDate);
  return goals.map((goal) => {
    const levels: HeatmapLevel[] = [];
    for (let bucket = 0; bucket < 24; bucket += 1) {
      let maxLevel: HeatmapLevel = 0;
      for (let d = 0; d < 7; d += 1) {
        const level = goal.activityLogs?.[dates[bucket * 7 + d]] ?? 0;
        if (level > maxLevel) maxLevel = level;
      }
      levels.push(maxLevel);
    }
    return {
      id: goal.id,
      label: goal.shortTitle ?? goal.title,
      levels,
    };
  });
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
