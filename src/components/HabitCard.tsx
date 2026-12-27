/**
 * Reusable Habit Card with title, subtitle, 7-day completion dots, and check button.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { Habit } from '@/types';
import { getTodayIsoDate } from '@/utils/dateUtils';
import { getHabitLast7Days, isHabitCompletedOnDate } from '@/utils/progressUtils';

export interface HabitCardProps {
  habit: Habit;
  onToggleToday: (habitId: string) => void;
}

export function HabitCard({ habit, onToggleToday }: HabitCardProps) {
  const { colors, isDark } = useAppTheme();
  const last7Days = getHabitLast7Days(habit);
  const isDoneToday = isHabitCompletedOnDate(habit, getTodayIsoDate());
  const checkIconColor = isDark ? colors.background : colors.card;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      <View style={styles.textColumn}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {habit.title}
        </Text>
        <Text style={[styles.subtitle, { color: colors.muted }]} numberOfLines={1}>
          {habit.subtitle}
        </Text>
      </View>

      <View style={styles.dotsRow} accessibilityLabel="Last 7 days completion">
        {last7Days.map((completed, index) => (
          <View
            key={`${habit.id}-day-${index}`}
            style={[
              styles.dot,
              {
                backgroundColor: completed ? colors.habit : colors.habitLevels[0],
              },
            ]}
          />
        ))}
      </View>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isDoneToday }}
        accessibilityLabel={`Mark ${habit.title} as ${isDoneToday ? 'incomplete' : 'done'}`}
        onPress={() => onToggleToday(habit.id)}
        style={({ pressed }) => [
          styles.checkbox,
          {
            borderColor: colors.habit,
            backgroundColor: isDoneToday ? colors.habit : 'transparent',
          },
          pressed && styles.pressed,
        ]}>
        {isDoneToday ? <Ionicons name="checkmark" size={22} color={checkIconColor} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two + Spacing.half,
  },
  textColumn: {
    flex: 1,
    gap: Spacing.half,
  },
  title: {
    ...Typography.body,
    fontWeight: '600',
  },
  subtitle: {
    ...Typography.caption,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  dot: {
    width: Spacing.two,
    height: Spacing.two,
    borderRadius: Radius.full,
  },
  checkbox: {
    width: 40,
    height: 40,
    borderWidth: 1.75,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
