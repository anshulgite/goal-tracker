/**
 * Reusable 3-column KPI Summary Card for the Statistics screen.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { StatMetric } from '@/types';

export interface StatsSummaryCardProps {
  metrics: readonly [StatMetric, StatMetric, StatMetric];
}

export function StatsSummaryCard({ metrics }: StatsSummaryCardProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      {metrics.map((metric) => (
        <View key={metric.label} style={styles.column}>
          <Text style={[styles.value, { color: colors.text }]}>{metric.value}</Text>
          <Text style={[styles.label, { color: colors.muted }]}>{metric.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  column: {
    flex: 1,
    gap: Spacing.half,
  },
  value: {
    ...Typography.title,
    fontSize: 24,
    lineHeight: 28,
  },
  label: {
    ...Typography.caption,
  },
});
