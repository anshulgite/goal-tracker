/**
 * Tracker screen: Weekly Habit Matrix & Mood Trend Line Chart.
 * Shares habit & mood state with Today via AppDataContext (single source of truth).
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  DataModeButton,
  DemoModeBadge,
  EmptyStateCard,
  HabitTrackerGrid,
  MoodTrendChart,
  WeekRangeSelector,
} from '@/components';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/context/ThemeContext';
import {
  buildWeekRangesForMonth,
  formatMonthYear,
  formatMoodRangeLabel,
  getWeekRangeIdForDay,
} from '@/utils/dateUtils';

export default function TrackerScreen() {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const { habits, moods, toggleHabitForDate } = useAppData();

  const now = useMemo(() => new Date(), []);
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const currentDay = now.getDate();

  const monthYearLabel = useMemo(() => formatMonthYear(now), [now]);
  const moodRangeLabel = useMemo(
    () => formatMoodRangeLabel(currentDay, monthIndex),
    [currentDay, monthIndex]
  );

  const weekRanges = useMemo(
    () => buildWeekRangesForMonth(year, monthIndex),
    [year, monthIndex]
  );

  const [selectedRangeId, setSelectedRangeId] = useState<string>(() =>
    getWeekRangeIdForDay(currentDay, weekRanges)
  );

  const activeRange = useMemo(
    () => weekRanges.find((range) => range.id === selectedRangeId) ?? weekRanges[0],
    [weekRanges, selectedRangeId]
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
            <Text style={[styles.monthLabel, { color: colors.muted }]}>
              {monthYearLabel}
            </Text>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: colors.text }]}>Tracker</Text>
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

        {/* Week Range Segmented Control */}
        <WeekRangeSelector
          ranges={weekRanges}
          selectedRangeId={activeRange.id}
          onSelectRange={setSelectedRangeId}
        />

        {/* Weekly Habit Matrix Card */}
        {habits.length === 0 ? (
          <EmptyStateCard
            icon="leaf-outline"
            accentColor={colors.habit}
            message="No habits yet. Tap + to add your first habit."
          />
        ) : (
          <HabitTrackerGrid
            habits={habits}
            year={year}
            monthIndex={monthIndex}
            days={activeRange.days}
            onToggleDate={toggleHabitForDate}
          />
        )}

        {/* Mood Trend Line Chart Card */}
        <MoodTrendChart
          moods={moods}
          year={year}
          monthIndex={monthIndex}
          maxDay={currentDay}
          rangeLabel={moodRangeLabel}
        />
      </ScrollView>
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
  monthLabel: {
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
  pressed: {
    opacity: 0.75,
  },
});
