/**
 * Progress to target card displayed under Goals on the Statistics screen.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { Goal } from '@/types';
import {
  getGoalCardPercent,
  getGoalHealthLabel,
  getGoalPaceProjection,
  getGoalStatsRowLabel,
} from '@/utils/progressUtils';

export interface ProgressToTargetCardProps {
  goals: readonly Goal[];
  onPressGoal?: (goalId: string) => void;
}

export function ProgressToTargetCard({
  goals,
  onPressGoal,
}: ProgressToTargetCardProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      <Text style={[styles.heading, { color: colors.text }]}>Progress to target</Text>

      <View style={styles.list}>
        {goals.map((goal) => {
          const percent = getGoalCardPercent(goal);
          const statusLabel = getGoalHealthLabel(goal.healthStatus);
          const rowLabel = getGoalStatsRowLabel(goal);
          const paceText = getGoalPaceProjection(goal);

          return (
            <Pressable
              key={goal.id}
              disabled={!onPressGoal}
              onPress={() => onPressGoal?.(goal.id)}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
              <View style={styles.topRow}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                  {rowLabel}
                </Text>
                <Text style={[styles.status, { color: colors.goal }]}>{statusLabel}</Text>
              </View>

              <View style={[styles.track, { backgroundColor: colors.goalLevels[0] }]}>
                <View
                  style={[
                    styles.fill,
                    { backgroundColor: colors.goal, width: `${percent}%` },
                  ]}
                />
              </View>

              <Text style={[styles.pace, { color: colors.muted }]}>{paceText}</Text>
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
    gap: Spacing.three,
  },
  heading: {
    ...Typography.body,
    fontWeight: '700',
  },
  list: {
    gap: Spacing.three,
  },
  item: {
    gap: Spacing.one + Spacing.half,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: {
    ...Typography.label,
    flex: 1,
  },
  status: {
    ...Typography.caption,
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
  pace: {
    ...Typography.caption,
    marginTop: Spacing.half,
  },
  pressed: {
    opacity: 0.8,
  },
});
