/**
 * Opening screen: Today (Habits & Goals).
 * Thin screen layer — reads state from AppDataContext/ThemeContext and delegates
 * UI cards and calculations to `src/components/` and `src/utils/`.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ActionSheetModal,
  ConfirmDialogModal,
  DataModeButton,
  DemoModeBadge,
  EmptyStateCard,
  GoalProgressCard,
  HabitCard,
  MoodSelectorCard,
  SegmentedToggle,
  type SegmentOption,
} from '@/components';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/context/ThemeContext';
import type { Habit } from '@/types';
import { formatHeaderDate } from '@/utils/dateUtils';
import {
  countCompletedHabitsToday,
  getBestHabitStreak,
  isGoalCompleted,
} from '@/utils/progressUtils';

type TodaySegment = 'habits' | 'goals';

export default function TodayScreen() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const {
    todayHabits,
    goals,
    todayMood,
    toggleHabitToday,
    deleteHabit,
    setTodayMood,
  } = useAppData();
  const [segment, setSegment] = useState<TodaySegment>('habits');
  const [actionHabit, setActionHabit] = useState<Habit | null>(null);
  const [deleteTargetHabit, setDeleteTargetHabit] = useState<Habit | null>(null);

  const handleOpenHabitActions = (habit: Habit) => {
    setActionHabit(habit);
  };

  const headerDateLabel = useMemo(() => formatHeaderDate(), []);
  const completedCount = useMemo(() => countCompletedHabitsToday(todayHabits), [todayHabits]);
  const bestStreak = useMemo(() => getBestHabitStreak(todayHabits), [todayHabits]);
  const activeGoals = useMemo(
    () => goals.filter((goal) => !isGoalCompleted(goal)),
    [goals]
  );
  const completedGoals = useMemo(
    () => goals.filter((goal) => isGoalCompleted(goal)),
    [goals]
  );

  const segmentOptions = useMemo<readonly SegmentOption<TodaySegment>[]>(
    () => [
      { value: 'habits', label: 'Habits', activeColor: colors.habit },
      { value: 'goals', label: 'Goals', activeColor: colors.goal },
    ],
    [colors.habit, colors.goal]
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={[styles.dateLabel, { color: colors.muted }]}>
              {headerDateLabel}
            </Text>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.text }]}>Today</Text>
              <DemoModeBadge />
            </View>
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

        {/* Segmented Control */}
        <SegmentedToggle
          options={segmentOptions}
          selectedValue={segment}
          onSelect={setSegment}
        />

        {/* Active Segment Content */}
        {segment === 'habits' ? (
          todayHabits.length === 0 ? (
            <EmptyStateCard
              showBrandMark
              message="No habits yet. Tap + to add your first habit."
            />
          ) : (
            <View style={styles.section}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryDone, { color: colors.text }]}>
                  {completedCount} of {todayHabits.length} done
                </Text>
                <Text style={[styles.summaryStreak, { color: colors.muted }]}>
                  {bestStreak} day streak
                </Text>
              </View>

              <View style={styles.list}>
                {todayHabits.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    onToggleToday={toggleHabitToday}
                    onOpenActions={handleOpenHabitActions}
                  />
                ))}
              </View>
            </View>
          )
        ) : goals.length === 0 ? (
          <EmptyStateCard
            icon="flag-outline"
            accentColor={colors.goal}
            message="No goals yet. Tap + to create your first goal."
          />
        ) : (
          <View style={styles.section}>
            <View style={styles.list}>
              {activeGoals.map((goal) => (
                <GoalProgressCard
                  key={goal.id}
                  goal={goal}
                  showActionLink={goal.healthStatus === 'at_risk'}
                  onPress={(goalId) =>
                    router.push({ pathname: '/goal/[id]', params: { id: goalId } })
                  }
                />
              ))}
            </View>

            {completedGoals.length > 0 ? (
              <View style={styles.completedSection}>
                <Text style={[styles.completedHeading, { color: colors.muted }]}>
                  Completed
                </Text>
                <View style={styles.list}>
                  {completedGoals.map((goal) => (
                    <GoalProgressCard
                      key={goal.id}
                      goal={goal}
                      onPress={(goalId) =>
                        router.push({ pathname: '/goal/[id]', params: { id: goalId } })
                      }
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        )}

        {/* Mood Check-In Card */}
        <MoodSelectorCard selectedMood={todayMood} onSelectMood={setTodayMood} />
      </ScrollView>

      {/* Theme-aware Habit Action Sheet */}
      <ActionSheetModal
        visible={actionHabit !== null}
        title={actionHabit?.title ?? ''}
        subtitle="Choose an action"
        onClose={() => setActionHabit(null)}
        actions={
          actionHabit
            ? [
                {
                  key: 'edit',
                  label: 'Edit habit',
                  icon: 'create-outline',
                  accentColor: colors.habit,
                  onPress: () =>
                    router.push({
                      pathname: '/modal/add',
                      params: { mode: 'edit', type: 'habit', id: actionHabit.id },
                    }),
                },
                {
                  key: 'delete',
                  label: 'Delete habit',
                  icon: 'trash-outline',
                  destructive: true,
                  onPress: () => setDeleteTargetHabit(actionHabit),
                },
              ]
            : []
        }
      />

      {/* Theme-aware Delete Habit Confirmation */}
      <ConfirmDialogModal
        visible={deleteTargetHabit !== null}
        title={`Delete "${deleteTargetHabit?.title ?? ''}"?`}
        message="This will also remove all completion history for this habit."
        confirmLabel="Delete"
        onCancel={() => setDeleteTargetHabit(null)}
        onConfirm={() => {
          if (deleteTargetHabit) {
            deleteHabit(deleteTargetHabit.id);
          }
        }}
      />
    </SafeAreaView>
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
  headerText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.half,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dateLabel: {
    ...Typography.caption,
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
  section: {
    gap: Spacing.two + Spacing.half,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.half,
  },
  summaryDone: {
    ...Typography.label,
    fontWeight: '700',
  },
  summaryStreak: {
    ...Typography.caption,
  },
  list: {
    gap: Spacing.two + Spacing.half,
  },
  completedSection: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  completedHeading: {
    ...Typography.caption,
    fontWeight: '600',
    paddingHorizontal: Spacing.half,
  },
  pressed: {
    opacity: 0.75,
  },
});
