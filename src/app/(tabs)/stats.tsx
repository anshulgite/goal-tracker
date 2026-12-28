/**
 * Statistics screen: Habits & Goals KPIs, 5-level activity heatmaps, and
 * Progress-to-target pace projections (Goals tab).
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ActivityHeatmapCard,
  DataModeButton,
  DemoModeBadge,
  EmptyStateCard,
  ProgressToTargetCard,
  SegmentedToggle,
  StatsSummaryCard,
  type SegmentOption,
} from '@/components';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/context/ThemeContext';
import type { StatsRange } from '@/types';
import {
  buildGoalHeatmapRows,
  buildHabitHeatmapRows,
  buildHeatmapColumns,
  getGoalKpiMetrics,
  getHabitKpiMetrics,
} from '@/utils/progressUtils';

type StatsTab = 'habits' | 'goals';

export default function StatsScreen() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { habits, goals, goalLogs } = useAppData();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<StatsTab>('habits');
  const [range, setRange] = useState<StatsRange>('week');

  const modeOptions = useMemo<readonly SegmentOption<StatsTab>[]>(
    () => [
      { value: 'habits', label: 'Habits', activeColor: colors.habit },
      { value: 'goals', label: 'Goals', activeColor: colors.goal },
    ],
    [colors.habit, colors.goal]
  );

  const rangeOptions = useMemo<readonly SegmentOption<StatsRange>[]>(
    () => [
      { value: 'week', label: '1 week', activeColor: colors.text },
      { value: 'month', label: '1 month', activeColor: colors.text },
      { value: 'year', label: '1 year', activeColor: colors.text },
    ],
    [colors.text]
  );

  const metrics = useMemo(
    () =>
      activeTab === 'habits'
        ? getHabitKpiMetrics(habits, range)
        : getGoalKpiMetrics(goals, range),
    [activeTab, habits, goals, range]
  );

  const columns = useMemo(() => buildHeatmapColumns(range), [range]);

  const heatmapRows = useMemo(
    () =>
      activeTab === 'habits'
        ? buildHabitHeatmapRows(habits, range)
        : buildGoalHeatmapRows(goals, goalLogs, range),
    [activeTab, habits, goals, goalLogs, range]
  );

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, Spacing.two) + Spacing.two },
        ]}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.text }]}>Statistics</Text>
            <DemoModeBadge />
          </View>

          <View style={styles.headerActions}>
            <DataModeButton />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              hitSlop={8}
              onPress={toggleTheme}
              style={({ pressed }) => [
                styles.themeButton,
                { backgroundColor: colors.card, borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={20}
                color={colors.text}
              />
            </Pressable>
          </View>
        </View>

        {/* Habits | Goals Toggle */}
        <SegmentedToggle
          options={modeOptions}
          selectedValue={activeTab}
          onSelect={setActiveTab}
        />

        {/* 1 week | 1 month | 1 year Toggle */}
        <SegmentedToggle
          options={rangeOptions}
          selectedValue={range}
          onSelect={setRange}
          compact
        />

        {/* 3-Column KPI Card */}
        <StatsSummaryCard metrics={metrics} />

        {/* Empty State or Activity Heatmap + Target Progress */}
        {(activeTab === 'habits' ? habits.length === 0 : goals.length === 0) ? (
          <EmptyStateCard
            icon="stats-chart-outline"
            accentColor={activeTab === 'habits' ? colors.habit : colors.goal}
            message="Complete habits or log goal progress to see your stats here."
          />
        ) : (
          <>
            <ActivityHeatmapCard
              rows={heatmapRows}
              columns={columns}
              levels={activeTab === 'habits' ? colors.habitLevels : colors.goalLevels}
              variant={range}
              showCompletionBadges={activeTab === 'goals'}
              resetKey={`${activeTab}-${range}`}
            />

            {activeTab === 'goals' ? (
              <ProgressToTargetCard
                goals={goals}
                onPressGoal={(goalId) =>
                  router.push({ pathname: '/goal/[id]', params: { id: goalId } })
                }
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    ...Typography.title,
  },
  themeButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
