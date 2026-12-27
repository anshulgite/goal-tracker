/**
 * Reusable M T W T F S S day-of-week multi-select toggle row.
 * Day index convention: 0 = Monday ... 6 = Sunday.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

const DAY_LABELS: readonly { index: number; short: string; full: string }[] = [
  { index: 0, short: 'M', full: 'Monday' },
  { index: 1, short: 'T', full: 'Tuesday' },
  { index: 2, short: 'W', full: 'Wednesday' },
  { index: 3, short: 'T', full: 'Thursday' },
  { index: 4, short: 'F', full: 'Friday' },
  { index: 5, short: 'S', full: 'Saturday' },
  { index: 6, short: 'S', full: 'Sunday' },
];

export interface DayOfWeekSelectorProps {
  selectedDays: readonly number[];
  onToggleDay: (dayIndex: number) => void;
}

export function DayOfWeekSelector({
  selectedDays,
  onToggleDay,
}: DayOfWeekSelectorProps) {
  const { colors, isDark } = useAppTheme();
  const selectedTextColor = isDark ? colors.background : colors.card;

  return (
    <View style={styles.row}>
      {DAY_LABELS.map((day) => {
        const isSelected = selectedDays.includes(day.index);
        return (
          <Pressable
            key={`${day.full}-${day.index}`}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={day.full}
            onPress={() => onToggleDay(day.index)}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: isSelected ? colors.habit : colors.card,
                borderColor: colors.habit,
              },
              pressed && styles.pressed,
            ]}>
            <Text
              style={[
                styles.label,
                { color: isSelected ? selectedTextColor : colors.text },
                isSelected && styles.labelSelected,
              ]}>
              {day.short}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.one + Spacing.half,
  },
  pill: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 48,
    borderWidth: 1.25,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...Typography.label,
    fontWeight: '500',
  },
  labelSelected: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
