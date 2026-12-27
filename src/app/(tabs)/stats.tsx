/**
 * Stats tab placeholder screen.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

export default function StatsScreen() {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Stats</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Placeholder — analytics for All Goals & filtered goal will live here.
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
