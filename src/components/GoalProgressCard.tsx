/**
 * Reusable Goal Progress Card for the Today -> Goals segment.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { Goal } from '@/types';
import {
  getGoalCardPercent,
  getGoalHealthLabel,
  getGoalSummaryText,
  isGoalCompleted,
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
  const completed = isGoalCompleted(goal);
  const percent = getGoalCardPercent(goal);
  const statusLabel = getGoalHealthLabel(goal.healthStatus, completed);
  const summaryText = getGoalSummaryText(goal);
  const barColor = completed ? colors.habit : colors.goal;
  const trackColor = completed ? colors.habitLevels[0] : colors.goalLevels[0];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open goal ${goal.title}`}
      onPress={() => onPress(goal.id)}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        completed && styles.completedCard,
        pressed && styles.pressed,
      ]}>
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          {completed ? (
            <Ionicons name="checkmark-circle" size={18} color={colors.habit} />
          ) : null}
          <Text
            style={[
              styles.title,
              { color: completed ? colors.muted : colors.text },
            ]}
            numberOfLines={1}>
            {goal.title}
          </Text>
        </View>
        <Text
          style={[
            styles.status,
            { color: completed ? colors.habit : colors.muted },
            completed && styles.statusCompleted,
          ]}>
          {statusLabel}
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: trackColor }]}>
        <View
          style={[
            styles.fill,
            { backgroundColor: barColor, width: `${percent}%` },
          ]}
        />
      </View>

      {summaryText ? (
        <Text style={[styles.summary, { color: colors.muted }]}>{summaryText}</Text>
      ) : null}

      {showActionLink && !completed ? (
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
  completedCard: {
    opacity: 0.82,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
    flex: 1,
  },
  title: {
    ...Typography.body,
    fontWeight: '600',
    flex: 1,
  },
  status: {
    ...Typography.caption,
  },
  statusCompleted: {
    fontWeight: '600',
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
