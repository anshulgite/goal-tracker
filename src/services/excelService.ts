/**
 * Excel (.xlsx) Export & Import service using SheetJS (`xlsx`) + SDK 58
 * `expo-file-system`, `expo-sharing`, and `expo-document-picker`.
 *
 * All workbook serialization, parsing, and validation live here — UI screens
 * never touch file system or XLSX APIs directly.
 */

import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import * as XLSX from 'xlsx';

import type {
  AppDataSnapshot,
  Goal,
  GoalHealthStatus,
  GoalLog,
  GoalStatus,
  GoalStep,
  GoalType,
  Habit,
  HeatmapLevel,
  MoodEntry,
  MoodOption,
  Task,
  TaskPriority,
  TaskStatus,
} from '@/types';
import { getTodayIsoDate } from '@/utils/dateUtils';

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const XLS_MIME = 'application/vnd.ms-excel';

const SHEET_NAMES = {
  habits: 'Habits',
  habitLogs: 'HabitLogs',
  goals: 'Goals',
  goalLogs: 'GoalLogs',
  moods: 'MoodEntries',
  tasks: 'Tasks',
} as const;

interface HabitRow {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  showOnToday: boolean;
  repeatDays: string;
  reminderTime: string;
  createdAt: string;
  updatedAt: string;
}

interface HabitLogRow {
  habitId: string;
  date: string;
  completed: boolean;
}

interface GoalRow {
  id: string;
  title: string;
  shortTitle: string;
  type: string;
  category: string;
  startDate: string;
  deadline: string;
  dueLabel: string;
  status: string;
  healthStatus: string;
  isCompleted: boolean;
  completedAt: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  unitLabel: string;
  paceUnitLabel: string;
  stepsJson: string;
  why: string;
  reward: string;
  reminderTime: string;
  activityLogsJson: string;
  createdAt: string;
  updatedAt: string;
}

interface GoalLogRow {
  id: string;
  goalId: string;
  amount: number;
  date: string;
}

interface MoodRow {
  id: string;
  date: string;
  mood: string;
  updatedAt: string;
}

interface TaskRow {
  id: string;
  title: string;
  notes: string;
  priority: string;
  status: string;
  dueDate: string;
  completedAt: string;
  goalId: string;
  planId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExcelImportSummary {
  habitsCount: number;
  habitLogsCount: number;
  goalsCount: number;
  goalLogsCount: number;
  moodsCount: number;
  tasksCount: number;
}

export interface ExcelImportResult {
  canceled: false;
  fileName: string;
  snapshot: AppDataSnapshot;
  summary: ExcelImportSummary;
}

export interface ExcelImportCanceled {
  canceled: true;
}

export interface ExcelExportResult {
  fileName: string;
  summary: ExcelImportSummary;
}

type RawSheetRow = Record<string, unknown>;

const VALID_MOODS: readonly MoodOption[] = ['happy', 'blank', 'sad', 'stressed', 'tired'];
const VALID_GOAL_TYPES: readonly GoalType[] = ['count', 'amount', 'checklist'];
const VALID_GOAL_STATUSES: readonly GoalStatus[] = ['active', 'completed', 'paused', 'archived'];
const VALID_HEALTH_STATUSES: readonly GoalHealthStatus[] = ['on_track', 'at_risk', 'behind'];
const VALID_PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high'];
const VALID_TASK_STATUSES: readonly TaskStatus[] = ['todo', 'in_progress', 'done'];

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && !Number.isNaN(value)) return String(value);
  return '';
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && !Number.isNaN(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  }
  return fallback;
}

function parseRepeatDays(raw: unknown): number[] | undefined {
  const str = asString(raw);
  if (!str) return undefined;
  const nums = str
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
  return nums.length > 0 ? nums : undefined;
}

function parseSteps(raw: unknown): GoalStep[] | undefined {
  const str = asString(raw);
  if (!str) return undefined;
  try {
    const parsed: unknown = JSON.parse(str);
    if (!Array.isArray(parsed)) return undefined;
    const steps: GoalStep[] = [];
    for (const item of parsed) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const id = asString(rec.id);
        const title = asString(rec.title);
        if (id && title) {
          steps.push({ id, title, isCompleted: asBoolean(rec.isCompleted, false) });
        }
      }
    }
    return steps;
  } catch {
    return undefined;
  }
}

function parseActivityLogs(raw: unknown): Record<string, HeatmapLevel> {
  const str = asString(raw);
  if (!str) return {};
  try {
    const parsed: unknown = JSON.parse(str);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, HeatmapLevel> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      const num = Math.round(asNumber(val, 0));
      if (key && num >= 1 && num <= 4) {
        result[key] = num as HeatmapLevel;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function readSheetRows(workbook: XLSX.WorkBook, sheetName: string): RawSheetRow[] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<RawSheetRow>(sheet, { defval: '' });
}

function countHabitLogs(habits: readonly Habit[]): number {
  let total = 0;
  for (const habit of habits) {
    total += Object.values(habit.completedDates).filter(Boolean).length;
  }
  return total;
}

function buildWorkbook(snapshot: AppDataSnapshot): XLSX.WorkBook {
  const habitRows: HabitRow[] = snapshot.habits.map((habit) => ({
    id: habit.id,
    title: habit.title,
    shortTitle: habit.shortTitle ?? '',
    subtitle: habit.subtitle,
    showOnToday: habit.showOnToday !== false,
    repeatDays: habit.repeatDays ? habit.repeatDays.join(',') : '',
    reminderTime: habit.reminderTime ?? '',
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
  }));

  const habitLogRows: HabitLogRow[] = [];
  for (const habit of snapshot.habits) {
    for (const [date, completed] of Object.entries(habit.completedDates)) {
      if (completed) {
        habitLogRows.push({ habitId: habit.id, date, completed: true });
      }
    }
  }

  const goalRows: GoalRow[] = snapshot.goals.map((goal) => ({
    id: goal.id,
    title: goal.title,
    shortTitle: goal.shortTitle ?? '',
    type: goal.type ?? 'count',
    category: goal.category,
    startDate: goal.startDate ?? '',
    deadline: goal.deadline ?? goal.targetDate ?? '',
    dueLabel: goal.dueLabel ?? '',
    status: goal.status,
    healthStatus: goal.healthStatus ?? 'on_track',
    isCompleted: Boolean(goal.isCompleted || goal.status === 'completed'),
    completedAt: goal.completedAt ?? '',
    currentValue: goal.currentValue ?? 0,
    targetValue: goal.targetValue ?? 0,
    unit: goal.unit ?? '',
    unitLabel: goal.unitLabel ?? '',
    paceUnitLabel: goal.paceUnitLabel ?? '',
    stepsJson: goal.steps ? JSON.stringify(goal.steps) : '',
    why: goal.why ?? '',
    reward: goal.reward ?? '',
    reminderTime: goal.reminderTime ?? '',
    activityLogsJson: goal.activityLogs ? JSON.stringify(goal.activityLogs) : '',
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  }));

  const goalLogRows: GoalLogRow[] = snapshot.goalLogs.map((log) => ({
    id: log.id,
    goalId: log.goalId,
    amount: log.amount,
    date: log.date,
  }));

  const moodRows: MoodRow[] = snapshot.moods.map((entry) => ({
    id: entry.id,
    date: entry.date,
    mood: entry.mood,
    updatedAt: entry.updatedAt,
  }));

  const taskRows: TaskRow[] = snapshot.tasks.map((task) => ({
    id: task.id,
    title: task.title,
    notes: task.notes ?? '',
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate ?? '',
    completedAt: task.completedAt ?? '',
    goalId: task.goalId ?? '',
    planId: task.planId ?? '',
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(habitRows),
    SHEET_NAMES.habits
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(habitLogRows),
    SHEET_NAMES.habitLogs
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(goalRows),
    SHEET_NAMES.goals
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(goalLogRows),
    SHEET_NAMES.goalLogs
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(moodRows),
    SHEET_NAMES.moods
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(taskRows),
    SHEET_NAMES.tasks
  );

  return workbook;
}

export async function exportDataToExcel(
  snapshot: AppDataSnapshot,
  modeLabel: 'real' | 'demo' = 'real'
): Promise<ExcelExportResult> {
  const workbook = buildWorkbook(snapshot);
  const dateStamp = getTodayIsoDate();
  const fileName = `goal-tracker-${modeLabel}-backup-${dateStamp}.xlsx`;

  const summary: ExcelImportSummary = {
    habitsCount: snapshot.habits.length,
    habitLogsCount: countHabitLogs(snapshot.habits),
    goalsCount: snapshot.goals.length,
    goalLogsCount: snapshot.goalLogs.length,
    moodsCount: snapshot.moods.length,
    tasksCount: snapshot.tasks.length,
  };

  if (Platform.OS === 'web') {
    XLSX.writeFile(workbook, fileName);
    return { fileName, summary };
  }

  const base64: string = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
  const file = new File(Paths.cache, fileName);
  if (file.exists) {
    file.delete();
  }
  file.create({ overwrite: true });
  file.write(base64, { encoding: 'base64' });

  const sharingAvailable = await Sharing.isAvailableAsync();
  if (!sharingAvailable) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: XLSX_MIME,
    dialogTitle: 'Export Goal Tracker Backup',
    UTI: 'org.openxmlformats.spreadsheetml.sheet',
  });

  return { fileName, summary };
}

function parseWorkbookToSnapshot(workbook: XLSX.WorkBook): AppDataSnapshot {
  const hasKnownSheet = Object.values(SHEET_NAMES).some((name) =>
    Boolean(workbook.Sheets[name])
  );
  if (!hasKnownSheet) {
    throw new Error(
      'Invalid backup file. Expected sheets named Habits, HabitLogs, Goals, GoalLogs, or MoodEntries.'
    );
  }

  const nowIso = new Date().toISOString();

  // HabitLogs map: habitId -> { date: true }
  const logsByHabit = new Map<string, Record<string, boolean>>();
  for (const row of readSheetRows(workbook, SHEET_NAMES.habitLogs)) {
    const habitId = asString(row.habitId);
    const date = asString(row.date).slice(0, 10);
    const completed = asBoolean(row.completed, true);
    if (!habitId || !date || !completed) continue;
    const existing = logsByHabit.get(habitId) ?? {};
    existing[date] = true;
    logsByHabit.set(habitId, existing);
  }

  const habits: Habit[] = [];
  for (const row of readSheetRows(workbook, SHEET_NAMES.habits)) {
    const id = asString(row.id);
    const title = asString(row.title);
    if (!id || !title) continue;
    habits.push({
      id,
      title,
      shortTitle: asString(row.shortTitle) || undefined,
      subtitle: asString(row.subtitle) || 'Daily habit',
      showOnToday: asBoolean(row.showOnToday, true),
      repeatDays: parseRepeatDays(row.repeatDays),
      reminderTime: asString(row.reminderTime) || undefined,
      completedDates: logsByHabit.get(id) ?? {},
      streakDays: 0,
      createdAt: asString(row.createdAt) || nowIso,
      updatedAt: asString(row.updatedAt) || nowIso,
    });
  }

  const goals: Goal[] = [];
  for (const row of readSheetRows(workbook, SHEET_NAMES.goals)) {
    const id = asString(row.id);
    const title = asString(row.title);
    if (!id || !title) continue;

    const rawType = asString(row.type) as GoalType;
    const type = VALID_GOAL_TYPES.includes(rawType) ? rawType : 'count';

    const rawStatus = asString(row.status) as GoalStatus;
    const status = VALID_GOAL_STATUSES.includes(rawStatus) ? rawStatus : 'active';

    const rawHealth = asString(row.healthStatus) as GoalHealthStatus;
    const healthStatus = VALID_HEALTH_STATUSES.includes(rawHealth) ? rawHealth : 'on_track';

    const deadline = asString(row.deadline) || undefined;
    goals.push({
      id,
      title,
      shortTitle: asString(row.shortTitle) || undefined,
      type,
      category: asString(row.category) || 'Personal',
      startDate: asString(row.startDate) || undefined,
      deadline,
      targetDate: deadline,
      dueLabel: asString(row.dueLabel) || undefined,
      status,
      healthStatus,
      isCompleted: asBoolean(row.isCompleted, status === 'completed'),
      completedAt: asString(row.completedAt) || undefined,
      currentValue: asNumber(row.currentValue, 0),
      targetValue: asNumber(row.targetValue, 0),
      unit: asString(row.unit) || undefined,
      unitLabel: asString(row.unitLabel) || undefined,
      paceUnitLabel: asString(row.paceUnitLabel) || undefined,
      steps: parseSteps(row.stepsJson),
      why: asString(row.why) || undefined,
      reward: asString(row.reward) || undefined,
      reminderTime: asString(row.reminderTime) || undefined,
      activityLogs: parseActivityLogs(row.activityLogsJson),
      createdAt: asString(row.createdAt) || nowIso,
      updatedAt: asString(row.updatedAt) || nowIso,
    });
  }

  const goalLogs: GoalLog[] = [];
  for (const row of readSheetRows(workbook, SHEET_NAMES.goalLogs)) {
    const id = asString(row.id);
    const goalId = asString(row.goalId);
    const date = asString(row.date).slice(0, 10);
    const amount = asNumber(row.amount, 0);
    if (!id || !goalId || !date || amount <= 0) continue;
    goalLogs.push({ id, goalId, amount, date });
  }

  const moods: MoodEntry[] = [];
  for (const row of readSheetRows(workbook, SHEET_NAMES.moods)) {
    const date = asString(row.date).slice(0, 10);
    const rawMood = asString(row.mood) as MoodOption;
    if (!date || !VALID_MOODS.includes(rawMood)) continue;
    moods.push({
      id: asString(row.id) || `mood-${date}`,
      date,
      mood: rawMood,
      updatedAt: asString(row.updatedAt) || nowIso,
    });
  }

  const tasks: Task[] = [];
  for (const row of readSheetRows(workbook, SHEET_NAMES.tasks)) {
    const id = asString(row.id);
    const title = asString(row.title);
    if (!id || !title) continue;
    const rawPriority = asString(row.priority) as TaskPriority;
    const rawStatus = asString(row.status) as TaskStatus;
    tasks.push({
      id,
      title,
      notes: asString(row.notes) || undefined,
      priority: VALID_PRIORITIES.includes(rawPriority) ? rawPriority : 'medium',
      status: VALID_TASK_STATUSES.includes(rawStatus) ? rawStatus : 'todo',
      dueDate: asString(row.dueDate) || undefined,
      completedAt: asString(row.completedAt) || undefined,
      goalId: asString(row.goalId) || null,
      planId: asString(row.planId) || null,
      createdAt: asString(row.createdAt) || nowIso,
      updatedAt: asString(row.updatedAt) || nowIso,
    });
  }

  return {
    habits,
    goals,
    goalLogs,
    moods,
    tasks,
    plans: [],
    meetings: [],
  };
}

export async function importDataFromExcel(): Promise<
  ExcelImportResult | ExcelImportCanceled
> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [XLSX_MIME, XLS_MIME],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return { canceled: true };
  }

  const asset = result.assets[0];
  let workbook: XLSX.WorkBook;

  try {
    if (Platform.OS === 'web') {
      if (asset.file) {
        const buffer = await asset.file.arrayBuffer();
        workbook = XLSX.read(buffer, { type: 'array' });
      } else if (asset.base64) {
        const stripped = asset.base64.includes(',')
          ? asset.base64.split(',')[1]
          : asset.base64;
        workbook = XLSX.read(stripped, { type: 'base64' });
      } else {
        throw new Error('Could not read the selected file.');
      }
    } else {
      const file = new File(asset.uri);
      const base64 = await file.base64();
      workbook = XLSX.read(base64, { type: 'base64' });
    }
  } catch {
    throw new Error('Could not parse this Excel file. Please select a valid .xlsx backup.');
  }

  const snapshot = parseWorkbookToSnapshot(workbook);
  const summary: ExcelImportSummary = {
    habitsCount: snapshot.habits.length,
    habitLogsCount: countHabitLogs(snapshot.habits),
    goalsCount: snapshot.goals.length,
    goalLogsCount: snapshot.goalLogs.length,
    moodsCount: snapshot.moods.length,
    tasksCount: snapshot.tasks.length,
  };

  return {
    canceled: false,
    fileName: asset.name,
    snapshot,
    summary,
  };
}
