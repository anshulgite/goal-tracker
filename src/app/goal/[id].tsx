/**
 * Goal detail dynamic route placeholder (e.g., /goal/123).
 * Backend analogy: GET /goals/{id} path-variable route.
 */

import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Goal Detail</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Placeholder — Goal ID: {id ?? 'unknown'}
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
