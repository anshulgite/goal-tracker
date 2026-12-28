/**
 * Clean theme-aware empty state card shown in Real mode before data is added.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DaytileLogo } from '@/components/DaytileLogo';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface EmptyStateCardProps {
  icon?: IoniconName;
  message: string;
  accentColor?: string;
  showBrandMark?: boolean;
}

export function EmptyStateCard({
  icon = 'sparkles-outline',
  message,
  accentColor,
  showBrandMark = false,
}: EmptyStateCardProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      {showBrandMark ? (
        <DaytileLogo variant="mark" size={44} />
      ) : (
        <Ionicons
          name={icon}
          size={24}
          color={accentColor ?? colors.muted}
        />
      )}
      <Text style={[styles.message, { color: colors.muted }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  message: {
    ...Typography.label,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
  },
});
