/**
 * Weekly Habit Matrix card for the Tracker screen.
 * Displays habits as rows and selected day numbers as interactive columns.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { Habit } from '@/types';
import { getTodayIsoDate, isFutureIsoDate, toIsoDate } from '@/utils/dateUtils';
import { isHabitCompletedOnDate } from '@/utils/progressUtils';

const LABEL_COLUMN_WIDTH = 92;

export interface HabitTrackerGridProps {
  habits: readonly Habit[];
  year: number;
  monthIndex: number;
  days: readonly number[];
  onToggleDate: (habitId: string, isoDate: string) => void;
}

export function HabitTrackerGrid({
  habits,
  year,
  monthIndex,
  days,
  onToggleDate,
}: HabitTrackerGridProps) {
  const { colors, isDark } = useAppTheme();
  const todayIso = getTodayIsoDate();
  const checkColor = isDark ? colors.background : colors.card;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      {/* Day column header row */}
      <View style={[styles.headerRow, { borderBottomColor: colors.border }]}>
        <View style={styles.labelCol} />
        <View style={styles.daysRow}>
          {days.map((day) => (
            <View key={`header-${day}`} style={styles.dayCell}>
              <Text style={[styles.dayHeaderText, { color: colors.muted }]}>{day}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Habit rows */}
      {habits.map((habit, rowIndex) => {
        const isLast = rowIndex === habits.length - 1;
        const displayName = habit.shortTitle ?? habit.title;

        return (
          <View
            key={habit.id}
            style={[
              styles.habitRow,
              !isLast && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
            ]}>
            <View style={styles.labelCol}>
              <Text style={[styles.habitName, { color: colors.text }]} numberOfLines={1}>
                {displayName}
              </Text>
            </View>

            <View style={styles.daysRow}>
              {days.map((day) => {
                const isoDate = toIsoDate(year, monthIndex, day);
                const isFuture = isFutureIsoDate(isoDate, todayIso);
                const isDone = isHabitCompletedOnDate(habit, isoDate);

                if (isFuture) {
                  return (
                    <View key={`${habit.id}-${isoDate}`} style={styles.dayCell}>
                      <View
                        style={[styles.futureDot, { backgroundColor: colors.muted }]}
                        accessibilityLabel={`${displayName} day ${day} upcoming`}
                      />
                    </View>
                  );
                }

                return (
                  <View key={`${habit.id}-${isoDate}`} style={styles.dayCell}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isDone }}
                      accessibilityLabel={`${displayName} on day ${day}`}
                      hitSlop={6}
                      onPress={() => onToggleDate(habit.id, isoDate)}
                      style={({ pressed }) => [
                        styles.pill,
                        {
                          backgroundColor: isDone ? colors.habit : colors.habitLevels[0],
                        },
                        pressed && styles.pressed,
                      ]}>
                      <Ionicons
                        name={isDone ? 'checkmark' : 'close'}
                        size={isDone ? 16 : 12}
                        color={isDone ? checkColor : colors.muted}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two + Spacing.half,
  },
  labelCol: {
    width: LABEL_COLUMN_WIDTH,
    paddingRight: Spacing.two,
  },
  habitName: {
    ...Typography.caption,
    fontWeight: '600',
  },
  daysRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.one,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayHeaderText: {
    ...Typography.caption,
  },
  pill: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  futureDot: {
    width: 3,
    height: 3,
    borderRadius: Radius.full,
  },
  pressed: {
    opacity: 0.72,
  },
});
