/**
 * Pill segmented control used to switch between Habits and Goals on Today.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  activeColor: string;
}

export interface SegmentedToggleProps<T extends string> {
  options: readonly SegmentOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
  compact?: boolean;
}

export function SegmentedToggle<T extends string>({
  options,
  selectedValue,
  onSelect,
  compact = false,
}: SegmentedToggleProps<T>) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}>
      {options.map((option) => {
        const isActive = option.value === selectedValue;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelect(option.value)}
            style={({ pressed }) => [
              styles.segment,
              compact && styles.segmentCompact,
              isActive && {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
              pressed && styles.pressed,
            ]}>
            <Text
              numberOfLines={1}
              style={[
                compact ? styles.labelCompact : styles.label,
                { color: isActive ? option.activeColor : colors.muted },
                isActive && styles.activeLabel,
              ]}>
              {option.label}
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
    gap: Spacing.one,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two + Spacing.half,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentCompact: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
  },
  label: {
    ...Typography.body,
    fontWeight: '500',
  },
  labelCompact: {
    ...Typography.label,
    fontWeight: '500',
  },
  activeLabel: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
});
