/**
 * Reusable Habit Card with title, subtitle, 7-day completion dots, check button,
 * and long-press / `•••` action trigger for Edit & Delete.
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
  onOpenActions?: (habit: Habit) => void;
}

export function HabitCard({ habit, onToggleToday, onOpenActions }: HabitCardProps) {
  const { colors, isDark } = useAppTheme();
  const last7Days = getHabitLast7Days(habit);
  const isDoneToday = isHabitCompletedOnDate(habit, getTodayIsoDate());
  const checkIconColor = isDark ? colors.background : colors.card;

  return (
    <Pressable
      onLongPress={() => onOpenActions?.(habit)}
      delayLongPress={350}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && onOpenActions && styles.cardPressed,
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

      {onOpenActions ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Options for ${habit.title}`}
          hitSlop={8}
          onPress={() => onOpenActions(habit)}
          style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}>
          <Ionicons name="ellipsis-vertical" size={16} color={colors.muted} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    gap: Spacing.two,
  },
  cardPressed: {
    opacity: 0.92,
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
  menuButton: {
    paddingVertical: Spacing.one,
    paddingLeft: 2,
    paddingRight: 2,
  },
  pressed: {
    opacity: 0.75,
  },
});
