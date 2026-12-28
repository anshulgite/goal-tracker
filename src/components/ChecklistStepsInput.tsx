/**
 * Reusable Checklist Steps editor for Goal creation (`Checklist` mode).
 * Displays added steps with remove buttons and an input + outlined `Add` button.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { GoalStep } from '@/types';

export interface ChecklistStepsInputProps {
  steps: readonly GoalStep[];
  onAddStep: (title: string) => void;
  onRemoveStep: (stepId: string) => void;
  onToggleStep?: (stepId: string) => void;
}

export function ChecklistStepsInput({
  steps,
  onAddStep,
  onRemoveStep,
  onToggleStep,
}: ChecklistStepsInputProps) {
  const { colors, isDark } = useAppTheme();
  const [draftStep, setDraftStep] = useState<string>('');
  const checkIconColor = isDark ? colors.background : colors.card;

  const handleAdd = () => {
    const trimmed = draftStep.trim();
    if (!trimmed) return;
    onAddStep(trimmed);
    setDraftStep('');
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>Steps</Text>

      {steps.length > 0 ? (
        <ScrollView
          nestedScrollEnabled
          style={[styles.stepsList, { borderColor: colors.border }]}
          showsVerticalScrollIndicator={true}>
          {steps.map((step, index) => {
            const isLast = index === steps.length - 1;
            return (
              <View
                key={step.id}
                style={[
                  styles.stepRow,
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: step.isCompleted }}
                  accessibilityLabel={step.title}
                  hitSlop={8}
                  onPress={() => onToggleStep?.(step.id)}
                  style={[
                    styles.checkbox,
                    {
                      borderColor: colors.goal,
                      backgroundColor: step.isCompleted ? colors.goal : 'transparent',
                    },
                  ]}>
                  {step.isCompleted ? (
                    <Ionicons name="checkmark" size={14} color={checkIconColor} />
                  ) : null}
                </Pressable>

                <Text
                  style={[
                    styles.stepTitle,
                    { color: step.isCompleted ? colors.muted : colors.text },
                  ]}
                  numberOfLines={2}>
                  {step.title}
                </Text>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove step ${step.title}`}
                  onPress={() => onRemoveStep(step.id)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}>
                  <Ionicons name="close" size={16} color={colors.muted} />
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={styles.addRow}>
        <TextInput
          value={draftStep}
          onChangeText={setDraftStep}
          placeholder="Add a step"
          placeholderTextColor={colors.muted}
          returnKeyType="done"
          onSubmitEditing={handleAdd}
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add step"
          onPress={handleAdd}
          disabled={draftStep.trim().length === 0}
          style={({ pressed }) => [
            styles.addButton,
            { borderColor: colors.goal },
            draftStep.trim().length === 0 && styles.addButtonDisabled,
            pressed && draftStep.trim().length > 0 && styles.pressed,
          ]}>
          <Text style={[styles.addButtonText, { color: colors.goal }]}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  label: {
    ...Typography.label,
    fontWeight: '700',
  },
  stepsList: {
    maxHeight: 160,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two + Spacing.half,
    gap: Spacing.two + Spacing.half,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    ...Typography.body,
    flex: 1,
  },
  removeButton: {
    padding: Spacing.one,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
    ...Typography.body,
  },
  addButton: {
    borderWidth: 1.25,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: {
    opacity: 0.45,
  },
  addButtonText: {
    ...Typography.label,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
});
