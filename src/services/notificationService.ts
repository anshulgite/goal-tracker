/**
 * Offline local notifications service powered by `expo-notifications` (SDK 58).
 * Works cleanly on Android APKs (even when the app is closed) and degrades
 * gracefully on Web preview without throwing runtime errors.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Habit } from '@/types';

const ANDROID_CHANNEL_ID = 'daytile-reminders';

// Configure foreground presentation so reminders buzz and show banners even while open.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    }),
  });
}

export interface ParsedReminderTime {
  hour24: number;
  minute: number;
}

/**
 * Parses either 'HH:mm' (24h) or 'hh:mm AM/PM' (12h) safely.
 */
export function parseReminderTimeString(raw?: string): ParsedReminderTime | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  // Match 12-hour format: e.g. '06:00 AM', '8:30 PM'
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    const h = Number(match12[1]);
    const m = Number(match12[2]);
    const meridiem = match12[3].toUpperCase();
    if (h < 1 || h > 12 || m < 0 || m > 59) return null;
    const hour24 = meridiem === 'AM' ? (h === 12 ? 0 : h) : h === 12 ? 12 : h + 12;
    return { hour24, minute: m };
  }

  // Match 24-hour format: e.g. '06:00', '20:45'
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h = Number(match24[1]);
    const m = Number(match24[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return { hour24: h, minute: m };
  }

  return null;
}

/**
 * Maps our app day index (0 = Mon ... 6 = Sun) to Expo's weekday (1 = Sun ... 7 = Sat).
 */
function toExpoWeekday(dayIndex: number): number {
  return dayIndex === 6 ? 1 : dayIndex + 2;
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: 'Habit & Goal Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
        enableVibrate: true,
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;

    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function cancelHabitReminder(habitId: string): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const matches = scheduled.filter(
      (req) => req.content.data?.habitId === habitId
    );
    await Promise.all(
      matches.map((req) => Notifications.cancelScheduledNotificationAsync(req.identifier))
    );
  } catch {
    // Ignore cancellation failures gracefully
  }
}

export async function scheduleHabitReminder(habit: Habit): Promise<void> {
  if (Platform.OS === 'web') return;

  await cancelHabitReminder(habit.id);

  const parsed = parseReminderTimeString(habit.reminderTime);
  if (!parsed) return;

  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  const days =
    habit.repeatDays && habit.repeatDays.length > 0
      ? habit.repeatDays.filter((d) => d >= 0 && d <= 6)
      : [0, 1, 2, 3, 4, 5, 6];

  await Promise.all(
    days.map((dayIndex) =>
      Notifications.scheduleNotificationAsync({
        content: {
          title: habit.title,
          body: habit.subtitle
            ? `${habit.subtitle} · Time for your daily habit!`
            : 'Time for your daily habit in daytile!',
          sound: 'default',
          data: { habitId: habit.id, type: 'habit-reminder' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
          weekday: toExpoWeekday(dayIndex),
          hour: parsed.hour24,
          minute: parsed.minute,
        },
      })
    )
  );
}

export async function syncHabitReminders(habits: readonly Habit[]): Promise<void> {
  if (Platform.OS === 'web') return;
  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const validHabitIds = new Set(habits.map((h) => h.id));

    // Cancel stale habit reminders that no longer exist
    await Promise.all(
      scheduled
        .filter((req) => {
          const data = req.content.data;
          return data?.type === 'habit-reminder' && typeof data.habitId === 'string' && !validHabitIds.has(data.habitId);
        })
        .map((req) => Notifications.cancelScheduledNotificationAsync(req.identifier))
    );

    // Reschedule active real habits that have reminders configured
    await Promise.all(
      habits
        .filter((habit) => Boolean(parseReminderTimeString(habit.reminderTime)))
        .map((habit) => scheduleHabitReminder(habit))
    );
  } catch {
    // Ignore sync errors gracefully
  }
}

export type TestNotificationResult = 'scheduled' | 'permission_denied' | 'unsupported';

export async function sendTestNotification(): Promise<TestNotificationResult> {
  if (Platform.OS === 'web') return 'unsupported';

  const granted = await ensureNotificationPermissions();
  if (!granted) return 'permission_denied';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'daytile Test',
      body: 'Notifications are working!',
      sound: 'default',
      data: { type: 'test' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      channelId: Platform.OS === 'android' ? ANDROID_CHANNEL_ID : undefined,
      seconds: 2,
      repeats: false,
    },
  });

  return 'scheduled';
}
