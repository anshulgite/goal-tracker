/**
 * Date formatting and comparison helpers.
 * Keep all date parsing/comparison pure and centralized here.
 */

import type { WeekRange } from '@/types';

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  const month = String(monthIndex + 1).padStart(2, '0');
  const dayStr = String(day).padStart(2, '0');
  return `${year}-${month}-${dayStr}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatHeaderDate(date: Date = new Date()): string {
  const weekday = WEEKDAYS[date.getDay()];
  const day = date.getDate();
  const month = MONTHS[date.getMonth()];
  return `${weekday}, ${day} ${month}`;
}

export function formatMonthYear(date: Date = new Date()): string {
  const month = MONTHS[date.getMonth()];
  return `${month} ${date.getFullYear()}`;
}

export function formatMoodRangeLabel(dayCount: number, monthIndex: number): string {
  const month = MONTHS[monthIndex] ?? '';
  return `1 to ${dayCount} ${month}`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function buildWeekRangesForMonth(year: number, monthIndex: number): WeekRange[] {
  const totalDays = getDaysInMonth(year, monthIndex);
  const ranges: WeekRange[] = [];

  for (let start = 1; start <= totalDays; start += 7) {
    const end = Math.min(start + 6, totalDays);
    const days: number[] = [];
    for (let day = start; day <= end; day += 1) {
      days.push(day);
    }
    const label = start === end ? `${start}` : `${start}-${end}`;
    ranges.push({ id: label, label, startDay: start, endDay: end, days });
  }

  return ranges;
}

export function getWeekRangeIdForDay(day: number, ranges: readonly WeekRange[]): string {
  const match = ranges.find((range) => day >= range.startDay && day <= range.endDay);
  return match?.id ?? ranges[0]?.id ?? '1-7';
}

export function getRecentIsoDates(count: number, endDate: Date = new Date()): string[] {
  const dates: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - offset);
    dates.push(toIsoDate(date.getFullYear(), date.getMonth(), date.getDate()));
  }
  return dates;
}

export function isToday(isoDate?: string): boolean {
  if (!isoDate) return false;
  return isoDate.slice(0, 10) === getTodayIsoDate();
}

export function isOverdue(isoDate?: string): boolean {
  if (!isoDate) return false;
  return isoDate.slice(0, 10) < getTodayIsoDate();
}

export function isFutureIsoDate(isoDate: string, todayIso: string = getTodayIsoDate()): boolean {
  return isoDate.slice(0, 10) > todayIso;
}

export function formatDisplayDate(isoDate?: string): string {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const monthIndex = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthLabel = SHORT_MONTHS[monthIndex];
  if (!monthLabel || Number.isNaN(day)) return isoDate;
  return `${day} ${monthLabel}`;
}

export function formatDdmmyyyy(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function addDaysIsoDate(baseIsoDate: string, daysToAdd: number): string {
  const [y, m, d] = baseIsoDate.slice(0, 10).split('-').map(Number);
  const date = new Date(y, m - 1, d + daysToAdd);
  return toIsoDate(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getDaysBetweenIsoDates(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.slice(0, 10).split('-').map(Number);
  const [ey, em, ed] = endIso.slice(0, 10).split('-').map(Number);
  const startMs = new Date(sy, sm - 1, sd).getTime();
  const endMs = new Date(ey, em - 1, ed).getTime();
  return Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
}

export function getMonthShortLabel(monthIndex: number): string {
  return SHORT_MONTHS[monthIndex] ?? '';
}

export function formatShortWeekdayDate(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const weekdayShort = WEEKDAYS[date.getDay()].slice(0, 3);
  const monthShort = SHORT_MONTHS[date.getMonth()];
  return `${weekdayShort}, ${date.getDate()} ${monthShort}`;
}
