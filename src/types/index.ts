/**
 * Domain entities, enums, and DTOs.
 * Backend analogy: Java entity classes, enums, and response DTOs.
 */

export type DataMode = 'real' | 'demo';

export type GoalStatus = 'active' | 'completed' | 'paused' | 'archived';
export type GoalHealthStatus = 'on_track' | 'at_risk' | 'behind';
export type GoalType = 'count' | 'amount' | 'checklist';
export type PlanStatus = 'not_started' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type MoodOption = 'happy' | 'blank' | 'sad' | 'stressed' | 'tired';

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;
export type StatsRange = 'week' | 'month' | 'year';

export interface WeekRange {
  id: string;
  label: string;
  startDay: number;
  endDay: number;
  days: number[];
}

export interface StatMetric {
  label: string;
  value: string;
}

export interface HeatmapRow {
  id: string;
  label: string;
  levels: readonly HeatmapLevel[];
  /** Human-readable detail string for each tile index (daily or weekly). */
  details: readonly string[];
  /** True on the tile where a goal was completed (Goals heatmap only). */
  completionFlags?: readonly boolean[];
  tooltipPrefix?: string;
}

export interface Habit {
  id: string;
  title: string;
  shortTitle?: string; // Compact label used in Tracker & Stats grids
  subtitle: string;
  showOnToday?: boolean; // True for core habits shown on Today checklist
  /** Days of week this habit repeats: 0 = Mon ... 6 = Sun. */
  repeatDays?: number[];
  /** Optional reminder time label (e.g., '06:00 AM'). */
  reminderTime?: string;
  /** Completion map keyed by ISO date ('YYYY-MM-DD') -> true/false. */
  completedDates: Record<string, boolean>;
  streakDays: number;
  createdAt: string; // ISO-8601 timestamp
  updatedAt: string;
}

export interface NewHabitInput {
  title: string;
  repeatDays: number[];
  reminderTime?: string;
}

export interface MoodEntry {
  id: string;
  date: string; // ISO date: 'YYYY-MM-DD'
  mood: MoodOption;
  updatedAt: string; // ISO-8601 timestamp
}

export interface GoalStep {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface GoalLog {
  id: string;
  goalId: string;
  amount: number;
  date: string; // ISO date: 'YYYY-MM-DD'
}

export interface Goal {
  id: string;
  title: string;
  shortTitle?: string; // Compact label used in Stats heatmap & target list
  type?: GoalType;
  description?: string;
  category: string;
  startDate?: string; // ISO date: 'YYYY-MM-DD'
  deadline?: string; // ISO date: 'YYYY-MM-DD'
  targetDate?: string; // ISO date: 'YYYY-MM-DD' (kept in sync with deadline)
  dueLabel?: string; // Display shorthand e.g., '31 Mar'
  status: GoalStatus;
  healthStatus?: GoalHealthStatus;
  isCompleted?: boolean;
  completedAt?: string; // ISO date: 'YYYY-MM-DD'
  currentValue?: number;
  targetValue?: number;
  unit?: string; // e.g., 'books', 'km'
  unitLabel?: string; // Display unit label e.g., 'books', 'km', 'milestones'
  paceUnitLabel?: string; // Singular/plural unit for pace text e.g., 'book', 'km', 'steps'
  steps?: GoalStep[];
  why?: string;
  reward?: string;
  reminderTime?: string; // e.g., '06:00 AM'
  /** Activity intensity map keyed by ISO date ('YYYY-MM-DD') -> level 1..4. */
  activityLogs?: Record<string, HeatmapLevel>;
  color?: string;
  createdAt: string; // ISO-8601 timestamp
  updatedAt: string;
}

export interface NewGoalInput {
  title: string;
  type: GoalType;
  targetValue?: number;
  unit?: string;
  currentValue?: number;
  steps?: GoalStep[];
  startDate: string; // ISO date: 'YYYY-MM-DD'
  deadline: string; // ISO date: 'YYYY-MM-DD'
  why?: string;
  reward?: string;
  reminderTime?: string;
}

export interface Plan {
  id: string;
  goalId: string; // FK -> Goal.id
  title: string;
  description?: string;
  orderIndex: number;
  targetDate?: string; // ISO date: 'YYYY-MM-DD'
  status: PlanStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string; // ISO date: 'YYYY-MM-DD'
  completedAt?: string;
  goalId?: string | null; // Optional FK -> Goal.id
  planId?: string | null; // Optional FK -> Plan.id
  createdAt: string;
  updatedAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  startAt: string; // ISO-8601 date-time
  durationMinutes: number;
  notes?: string;
  goalId?: string | null; // Optional FK -> Goal.id
  planId?: string | null; // Optional FK -> Plan.id
  createdAt: string;
  updatedAt: string;
}

export interface ProgressSummary {
  goalId: string | null; // null = All Goals combined
  progressPercent: number; // 0..100
  totalGoals?: number;
  activeGoals?: number;
  totalPlans: number;
  completedPlans: number;
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  dueTodayTasks: number;
  upcomingMeetingsCount: number;
}

export interface AppDataSnapshot {
  goals: Goal[];
  goalLogs: GoalLog[];
  plans: Plan[];
  tasks: Task[];
  meetings: Meeting[];
  habits: Habit[];
  moods: MoodEntry[];
}
