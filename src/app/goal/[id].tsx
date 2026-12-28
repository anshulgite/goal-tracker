/**
 * Goal Detail screen (`/goal/[id]`) with progress summary, expected-progress
 * marker line, pace callout, milestones / checklist steps, why & reward,
 * recent logs, and sticky `+ Log` button opening LogProgressSheet.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ActionSheetModal,
  ConfirmDialogModal,
  LogProgressSheet,
} from '@/components';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/context/ThemeContext';
import type { GoalLog } from '@/types';
import { formatShortWeekdayDate } from '@/utils/dateUtils';
import {
  getExpectedProgressPercent,
  getGoalCardPercent,
  getGoalDueSubtitle,
  getGoalHealthLabel,
  getGoalLogCtaLabel,
  getGoalMilestones,
  getGoalPaceCallout,
  isGoalCompleted,
} from '@/utils/progressUtils';

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark, toggleTheme } = useAppTheme();
  const {
    goals,
    goalLogs,
    addGoalLog,
    deleteGoalLog,
    deleteGoal,
    reopenGoal,
    toggleGoalStep,
  } = useAppData();
  const [logSheetOpen, setLogSheetOpen] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [confirmDeleteGoalOpen, setConfirmDeleteGoalOpen] = useState<boolean>(false);
  const [deleteLogTarget, setDeleteLogTarget] = useState<GoalLog | null>(null);

  const onAccentText = isDark ? colors.background : colors.card;

  const goal = useMemo(
    () => goals.find((item) => item.id === id),
    [goals, id]
  );

  const recentLogs = useMemo(
    () =>
      goal
        ? goalLogs
            .filter((entry) => entry.goalId === goal.id)
            .sort((a, b) => (a.date < b.date ? 1 : -1))
        : [],
    [goal, goalLogs]
  );

  if (!goal) {
    return (
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <View style={styles.notFound}>
          <Text style={[styles.title, { color: colors.text }]}>Goal not found</Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backPill, { backgroundColor: colors.goal }]}>
            <Text style={[styles.ctaText, { color: onAccentText }]}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const unit = (goal.unit ?? goal.unitLabel ?? '').trim();
  const currentValue = goal.currentValue ?? 0;
  const targetValue = goal.targetValue ?? 0;
  const completed = isGoalCompleted(goal);
  const actualPercent = getGoalCardPercent(goal);
  const expectedPercent = getExpectedProgressPercent(goal);
  const statusLabel = getGoalHealthLabel(goal.healthStatus, completed);
  const dueSubtitle = getGoalDueSubtitle(goal);
  const paceCallout = getGoalPaceCallout(goal);
  const milestones = getGoalMilestones(goal);
  const isChecklist = goal.type === 'checklist' && Boolean(goal.steps);
  const ctaLabel = getGoalLogCtaLabel(goal);
  const hasWhyOrReward = Boolean(goal.why || goal.reward);
  const accentColor = completed ? colors.habit : colors.goal;
  const trackColor = completed ? colors.habitLevels[0] : colors.goalLevels[0];

  const handleOpenGoalMenu = () => {
    setMenuOpen(true);
  };

  const handleDeleteLog = (entry: GoalLog) => {
    setDeleteLogTarget(entry);
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        {/* A. Header */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={8}
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Ionicons name="chevron-back" size={16} color={colors.muted} />
            <Text style={[styles.backText, { color: colors.muted }]}>Back</Text>
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Goal options"
              hitSlop={8}
              onPress={handleOpenGoalMenu}
              style={({ pressed }) => [
                styles.themeButton,
                { backgroundColor: colors.card, borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="ellipsis-horizontal" size={18} color={colors.text} />
            </Pressable>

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

        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.text }]}>{goal.title}</Text>
          {dueSubtitle ? (
            <Text style={[styles.subtitle, { color: colors.muted }]}>{dueSubtitle}</Text>
          ) : null}
        </View>

        {/* B. Progress Summary Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <View style={styles.progressHeader}>
            <View style={styles.valueRow}>
              <Text style={[styles.bigNumber, { color: colors.text }]}>{currentValue}</Text>
              <Text style={[styles.ofTarget, { color: colors.muted }]}>
                of {targetValue} {unit}
              </Text>
            </View>
            <Text style={[styles.statusText, { color: accentColor }]}>{statusLabel}</Text>
          </View>

          <View style={styles.barWrapper}>
            <View style={[styles.track, { backgroundColor: trackColor }]}>
              <View
                style={[
                  styles.fill,
                  { backgroundColor: accentColor, width: `${actualPercent}%` },
                ]}
              />
            </View>

            {/* Vertical Expected Progress Marker (hidden once completed) */}
            {!completed && expectedPercent > 0 && expectedPercent < 100 ? (
              <View
                pointerEvents="none"
                style={[
                  styles.expectedMarker,
                  {
                    left: `${expectedPercent}%`,
                    backgroundColor: colors.text,
                  },
                ]}
              />
            ) : null}
          </View>

          <Text style={[styles.markerCaption, { color: colors.muted }]}>
            {completed
              ? 'Target reached — nicely done!'
              : 'The line marks where you should be today.'}
          </Text>
        </View>

        {/* C. Pace Callout Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: accentColor },
          ]}>
          <Text style={[styles.paceHeadline, { color: colors.text }]}>
            {completed ? 'Goal completed!' : paceCallout.headline}
          </Text>
          <Text style={[styles.paceSubtext, { color: colors.muted }]}>
            {completed
              ? 'Reopen from the ••• menu if you want to log more progress.'
              : paceCallout.subtext}
          </Text>
        </View>

        {/* D. Milestones (Count/Amount) or Checkable Steps (Checklist) */}
        {isChecklist && goal.steps ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Steps</Text>
            <View style={styles.stepsList}>
              {goal.steps.map((step, index) => {
                const isLast = index === (goal.steps?.length ?? 0) - 1;
                return (
                  <Pressable
                    key={step.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: step.isCompleted }}
                    onPress={() => toggleGoalStep(goal.id, step.id)}
                    style={({ pressed }) => [
                      styles.stepRow,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.border,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <View
                      style={[
                        styles.stepCheckbox,
                        {
                          borderColor: colors.goal,
                          backgroundColor: step.isCompleted ? colors.goal : 'transparent',
                        },
                      ]}>
                      {step.isCompleted ? (
                        <Ionicons name="checkmark" size={14} color={onAccentText} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.stepText,
                        { color: step.isCompleted ? colors.muted : colors.text },
                        step.isCompleted && styles.stepTextDone,
                      ]}>
                      {step.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Milestones</Text>
            <View style={styles.milestonesRow}>
              {milestones.map((chip) => (
                <View
                  key={`ms-${chip.percent}`}
                  style={[
                    styles.milestoneChip,
                    {
                      backgroundColor: chip.reached ? colors.goal : colors.goalLevels[0],
                    },
                  ]}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    style={[
                      styles.milestoneText,
                      { color: chip.reached ? onAccentText : colors.muted },
                      chip.reached && styles.milestoneTextReached,
                    ]}>
                    {chip.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* E. Why & Reward Card */}
        {hasWhyOrReward ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            {goal.why ? (
              <View style={styles.infoBlock}>
                <Text style={[styles.infoLabel, { color: colors.muted }]}>
                  Why I want this
                </Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>{goal.why}</Text>
              </View>
            ) : null}

            {goal.reward ? (
              <View style={styles.infoBlock}>
                <Text style={[styles.infoLabel, { color: colors.muted }]}>
                  Reward at {targetValue} {unit}
                </Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {goal.reward}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* F. Recent Logs Card */}
        {!isChecklist ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Recent logs</Text>
            {recentLogs.length === 0 ? (
              <Text style={[styles.emptyLogs, { color: colors.muted }]}>
                No sessions logged yet. Tap below to add your first entry.
              </Text>
            ) : (
              <View style={styles.logsList}>
                {recentLogs.map((entry, index) => {
                  const isLast = index === recentLogs.length - 1;
                  return (
                    <View
                      key={entry.id}
                      style={[
                        styles.logRow,
                        !isLast && {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: colors.border,
                        },
                      ]}>
                      <Text style={[styles.logDate, { color: colors.text }]}>
                        {formatShortWeekdayDate(entry.date)}
                      </Text>
                      <View style={styles.logRight}>
                        <Text style={[styles.logAmount, { color: colors.text }]}>
                          {entry.amount} {unit}
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Delete log from ${formatShortWeekdayDate(entry.date)}`}
                          hitSlop={8}
                          onPress={() => handleDeleteLog(entry)}
                          style={({ pressed }) => [styles.logDeleteBtn, pressed && styles.pressed]}>
                          <Ionicons name="close" size={16} color={colors.muted} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* G. Sticky Bottom CTA (Count / Amount goals) */}
      {!isChecklist ? (
        <View style={styles.footer}>
          {completed ? (
            <View
              accessibilityRole="text"
              style={[
                styles.ctaButton,
                styles.completedCta,
                { backgroundColor: colors.habitLevels[0], borderColor: colors.habit },
              ]}>
              <Ionicons name="checkmark-circle" size={20} color={colors.habit} />
              <Text style={[styles.ctaText, { color: colors.habit }]}>Completed</Text>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setLogSheetOpen(true)}
              style={({ pressed }) => [
                styles.ctaButton,
                { backgroundColor: colors.goal },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.ctaText, { color: onAccentText }]}>{ctaLabel}</Text>
            </Pressable>
          )}
        </View>
      ) : null}

      {!completed ? (
        <LogProgressSheet
          visible={logSheetOpen}
          goal={goal}
          onClose={() => setLogSheetOpen(false)}
          onSave={(amount, dateIso) => addGoalLog(goal.id, amount, dateIso)}
        />
      ) : null}

      {/* Theme-aware Goal Action Sheet */}
      <ActionSheetModal
        visible={menuOpen}
        title={goal.title}
        subtitle="Choose an action"
        onClose={() => setMenuOpen(false)}
        actions={[
          ...(completed
            ? [
                {
                  key: 'reopen',
                  label: 'Reopen goal',
                  icon: 'refresh-outline' as const,
                  accentColor: colors.habit,
                  onPress: () => reopenGoal(goal.id),
                },
              ]
            : []),
          {
            key: 'edit',
            label: 'Edit goal',
            icon: 'create-outline',
            accentColor: colors.goal,
            onPress: () =>
              router.push({
                pathname: '/modal/add',
                params: { mode: 'edit', type: 'goal', id: goal.id },
              }),
          },
          {
            key: 'delete',
            label: 'Delete goal',
            icon: 'trash-outline',
            destructive: true,
            onPress: () => setConfirmDeleteGoalOpen(true),
          },
        ]}
      />

      {/* Theme-aware Delete Goal Confirmation */}
      <ConfirmDialogModal
        visible={confirmDeleteGoalOpen}
        title={`Delete "${goal.title}"?`}
        message="This will also remove all logged progress for this goal."
        confirmLabel="Delete"
        onCancel={() => setConfirmDeleteGoalOpen(false)}
        onConfirm={() => {
          deleteGoal(goal.id);
          router.back();
        }}
      />

      {/* Theme-aware Delete Log Confirmation */}
      <ConfirmDialogModal
        visible={deleteLogTarget !== null}
        title="Delete this log?"
        message={
          deleteLogTarget
            ? `Remove ${deleteLogTarget.amount}${unit ? ` ${unit}` : ''} on ${formatShortWeekdayDate(deleteLogTarget.date)} and subtract it from your progress?`
            : ''
        }
        confirmLabel="Delete"
        onCancel={() => setDeleteLogTarget(null)}
        onConfirm={() => {
          if (deleteLogTarget) {
            deleteGoalLog(goal.id, deleteLogTarget.id);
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
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingRight: Spacing.three,
  },
  backText: {
    ...Typography.body,
  },
  themeButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    gap: Spacing.half,
    marginTop: -Spacing.two,
  },
  title: {
    ...Typography.title,
  },
  subtitle: {
    ...Typography.caption,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one + Spacing.half,
  },
  bigNumber: {
    fontSize: 32,
    lineHeight: 36,
    fontWeight: '700',
  },
  ofTarget: {
    ...Typography.caption,
  },
  statusText: {
    ...Typography.label,
    fontWeight: '700',
  },
  barWrapper: {
    position: 'relative',
    justifyContent: 'center',
    paddingVertical: Spacing.one,
  },
  track: {
    height: Spacing.two + 1,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  expectedMarker: {
    position: 'absolute',
    width: 2,
    height: 18,
    borderRadius: 1,
    marginLeft: -1,
  },
  markerCaption: {
    ...Typography.caption,
  },
  paceHeadline: {
    ...Typography.body,
    fontWeight: '700',
  },
  paceSubtext: {
    ...Typography.caption,
  },
  cardTitle: {
    ...Typography.body,
    fontWeight: '700',
  },
  milestonesRow: {
    flexDirection: 'row',
    gap: Spacing.one + Spacing.half,
    marginTop: Spacing.half,
  },
  milestoneChip: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  milestoneTextReached: {
    fontWeight: '700',
  },
  stepsList: {
    marginTop: Spacing.half,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    paddingVertical: Spacing.two + Spacing.half,
  },
  stepCheckbox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    ...Typography.body,
    flex: 1,
  },
  stepTextDone: {
    textDecorationLine: 'line-through',
  },
  infoBlock: {
    gap: 2,
  },
  infoLabel: {
    ...Typography.caption,
  },
  infoValue: {
    ...Typography.body,
    fontWeight: '700',
  },
  logsList: {
    marginTop: Spacing.half,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
  },
  logDate: {
    ...Typography.label,
    fontWeight: '400',
  },
  logAmount: {
    ...Typography.label,
    fontWeight: '600',
  },
  logRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  logDeleteBtn: {
    padding: 2,
  },
  emptyLogs: {
    ...Typography.caption,
  },
  footer: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  ctaButton: {
    flexDirection: 'row',
    gap: Spacing.two,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedCta: {
    borderWidth: 1.25,
  },
  ctaText: {
    ...Typography.body,
    fontWeight: '700',
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  backPill: {
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two + Spacing.half,
  },
  pressed: {
    opacity: 0.78,
  },
});
