/**
 * Reusable Mood Check-In Card shown below both Habits and Goals on Today.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { MoodOption } from '@/types';

const MOOD_ITEMS: readonly { value: MoodOption; label: string }[] = [
  { value: 'happy', label: 'Happy' },
  { value: 'blank', label: 'Blank' },
  { value: 'sad', label: 'Sad' },
  { value: 'stressed', label: 'Stressed' },
  { value: 'tired', label: 'Tired' },
];

export interface MoodSelectorCardProps {
  selectedMood: MoodOption | null;
  onSelectMood: (mood: MoodOption) => void;
}

export function MoodSelectorCard({
  selectedMood,
  onSelectMood,
}: MoodSelectorCardProps) {
  const { colors, isDark } = useAppTheme();
  const selectedTextColor = isDark ? colors.background : colors.card;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      <Text style={[styles.title, { color: colors.text }]}>How do you feel?</Text>

      <View style={styles.row}>
        {MOOD_ITEMS.map((item) => {
          const isSelected = item.value === selectedMood;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
              onPress={() => onSelectMood(item.value)}
              style={({ pressed }) => [
                styles.pill,
                {
                  backgroundColor: isSelected ? colors.mood : colors.card,
                  borderColor: isSelected ? colors.mood : colors.border,
                },
                pressed && styles.pressed,
              ]}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[
                  styles.pillLabel,
                  { color: isSelected ? selectedTextColor : colors.text },
                  isSelected && styles.pillLabelSelected,
                ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + Spacing.half,
  },
  title: {
    ...Typography.body,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.one + Spacing.half,
  },
  pill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.one,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  pillLabel: {
    ...Typography.caption,
    fontWeight: '500',
  },
  pillLabelSelected: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
});
