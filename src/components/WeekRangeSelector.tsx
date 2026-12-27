/**
 * Segmented week-range pill control for the Tracker screen (e.g., 1-7 .. 29-31).
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { WeekRange } from '@/types';

export interface WeekRangeSelectorProps {
  ranges: readonly WeekRange[];
  selectedRangeId: string;
  onSelectRange: (rangeId: string) => void;
}

export function WeekRangeSelector({
  ranges,
  selectedRangeId,
  onSelectRange,
}: WeekRangeSelectorProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}>
      {ranges.map((range) => {
        const isActive = range.id === selectedRangeId;
        return (
          <Pressable
            key={range.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelectRange(range.id)}
            style={({ pressed }) => [
              styles.segment,
              isActive && {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
              pressed && styles.pressed,
            ]}>
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: isActive ? colors.text : colors.muted },
                isActive && styles.activeLabel,
              ]}>
              {range.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.one,
    gap: Spacing.half,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.one,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  label: {
    ...Typography.caption,
    fontWeight: '500',
  },
  activeLabel: {
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
