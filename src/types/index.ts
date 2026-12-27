/**
 * Domain entities, enums, and DTOs.
 * Backend analogy: Java entity classes, enums, and response DTOs.
 */

export type GoalStatus = 'active' | 'completed' | 'paused' | 'archived';
export type GoalHealthStatus = 'on_track' | 'at_risk' | 'behind';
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
  tooltipPrefix?: string;
}

export interface Habit {
  id: string;
  title: string;
  shortTitle?: string; // Compact label used in Tracker & Stats grids
  subtitle: string;
  showOnToday?: boolean; // True for core habits shown on Today checklist
  /** Completion map keyed by ISO date ('YYYY-MM-DD') -> true/false. */
  completedDates: Record<string, boolean>;
  streakDays: number;
  createdAt: string; // ISO-8601 timestamp
  updatedAt: string;
}

export interface MoodEntry {
  id: string;
  date: string; // ISO date: 'YYYY-MM-DD'
  mood: MoodOption;
  updatedAt: string; // ISO-8601 timestamp
}

export interface Goal {
  id: string;
  title: string;
  shortTitle?: string; // Compact label used in Stats heatmap & target list
  description?: string;
  category: string;
  targetDate?: string; // ISO date: 'YYYY-MM-DD'
  dueLabel?: string; // Display shorthand e.g., '31 Mar'
  status: GoalStatus;
  healthStatus?: GoalHealthStatus;
  currentValue?: number;
  targetValue?: number;
  unitLabel?: string; // e.g., 'books', 'km', 'milestones'
  paceUnitLabel?: string; // Singular/plural unit for pace text e.g., 'book', 'km', 'steps'
  /** Activity intensity map keyed by ISO date ('YYYY-MM-DD') -> level 1..4. */
  activityLogs?: Record<string, HeatmapLevel>;
  color?: string;
  createdAt: string; // ISO-8601 timestamp
  updatedAt: string;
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
  plans: Plan[];
  tasks: Task[];
  meetings: Meeting[];
  habits: Habit[];
  moods: MoodEntry[];
}
