/**
 * Reusable Goal Progress Card for the Today -> Goals segment.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { Goal } from '@/types';
import {
  getGoalCardPercent,
  getGoalHealthLabel,
  getGoalSummaryText,
} from '@/utils/progressUtils';

export interface GoalProgressCardProps {
  goal: Goal;
  onPress: (goalId: string) => void;
  showActionLink?: boolean;
}

export function GoalProgressCard({
  goal,
  onPress,
  showActionLink = false,
}: GoalProgressCardProps) {
  const colors = useThemeColors();
  const percent = getGoalCardPercent(goal);
  const statusLabel = getGoalHealthLabel(goal.healthStatus);
  const summaryText = getGoalSummaryText(goal);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open goal ${goal.title}`}
      onPress={() => onPress(goal.id)}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && styles.pressed,
      ]}>
      <View style={styles.topRow}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {goal.title}
        </Text>
        <Text style={[styles.status, { color: colors.muted }]}>{statusLabel}</Text>
      </View>

      <View style={[styles.track, { backgroundColor: colors.goalLevels[0] }]}>
        <View
          style={[
            styles.fill,
            { backgroundColor: colors.goal, width: `${percent}%` },
          ]}
        />
      </View>

      {summaryText ? (
        <Text style={[styles.summary, { color: colors.muted }]}>{summaryText}</Text>
      ) : null}

      {showActionLink ? (
        <Text style={[styles.actionLink, { color: colors.goal }]}>
          Open goal and log {'\u203A'}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: {
    ...Typography.body,
    fontWeight: '600',
    flex: 1,
  },
  status: {
    ...Typography.caption,
  },
  track: {
    height: Spacing.two,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  summary: {
    ...Typography.caption,
    marginTop: Spacing.half,
  },
  actionLink: {
    ...Typography.label,
    marginTop: Spacing.one,
  },
  pressed: {
    opacity: 0.85,
  },
});
