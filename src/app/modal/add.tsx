/**
 * Quick Add modal placeholder.
 * Will let the user create a Goal, Plan, Task, or Meeting from anywhere.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

export default function QuickAddModalScreen() {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Quick Add</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Placeholder — create Goal, Plan, Task, or Meeting form will live here.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  title: {
    ...Typography.title,
  },
  subtitle: {
    ...Typography.body,
    textAlign: 'center',
  },
});
