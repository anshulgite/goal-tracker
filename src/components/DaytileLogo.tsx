/**
 * Reusable theme-aware SVG logo for `daytile`.
 * 4x3 rounded-tile grid forming an ascending green check mark ending in Goal terracotta.
 */

import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { Spacing } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

export type DaytileLogoVariant = 'horizontal' | 'stacked' | 'mark';

export interface DaytileLogoProps {
  variant?: DaytileLogoVariant;
  /** Width of the 4x3 tile mark in dp. Defaults to 36 (mark), 34 (horizontal), or 68 (stacked). */
  size?: number;
  showTagline?: boolean;
}

const COLS = 4;
const ROWS = 3;
const TILE = 10;
const GAP = 2;
const RADIUS = 2.4;
const VIEWBOX_W = COLS * TILE + (COLS - 1) * GAP; // 46
const VIEWBOX_H = ROWS * TILE + (ROWS - 1) * GAP; // 34

export function DaytileLogo({
  variant = 'horizontal',
  size,
  showTagline = false,
}: DaytileLogoProps) {
  const colors = useThemeColors();

  const defaultMarkWidth = variant === 'stacked' ? 68 : variant === 'horizontal' ? 34 : 36;
  const markWidth = size ?? defaultMarkWidth;
  const markHeight = Math.round((markWidth * VIEWBOX_H) / VIEWBOX_W);

  const getTileColor = (row: number, col: number): string => {
    if (row === 1 && col === 0) return colors.habitLevels[2];
    if (row === 2 && col === 1) return colors.habitLevels[3];
    if (row === 1 && col === 2) return colors.habitLevels[4];
    if (row === 0 && col === 3) return colors.goal;
    return colors.habitLevels[0];
  };

  const renderMark = () => (
    <Svg
      width={markWidth}
      height={markHeight}
      viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
      accessibilityLabel="daytile logo mark">
      {Array.from({ length: ROWS }).map((_, row) =>
        Array.from({ length: COLS }).map((__, col) => (
          <Rect
            key={`tile-${row}-${col}`}
            x={col * (TILE + GAP)}
            y={row * (TILE + GAP)}
            width={TILE}
            height={TILE}
            rx={RADIUS}
            ry={RADIUS}
            fill={getTileColor(row, col)}
          />
        ))
      )}
    </Svg>
  );

  if (variant === 'mark') {
    return renderMark();
  }

  const wordmarkFontSize =
    variant === 'stacked' ? Math.round(markWidth * 0.44) : Math.round(markWidth * 0.62);
  const taglineFontSize = Math.max(11, Math.round(wordmarkFontSize * 0.42));

  if (variant === 'stacked') {
    return (
      <View style={styles.stackedContainer}>
        {renderMark()}
        <Text
          style={[
            styles.wordmark,
            {
              color: colors.text,
              fontSize: wordmarkFontSize,
              lineHeight: Math.round(wordmarkFontSize * 1.15),
            },
          ]}>
          daytile
        </Text>
        {showTagline ? (
          <Text style={[styles.tagline, { color: colors.muted, fontSize: taglineFontSize }]}>
            Small steps, every day
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.horizontalContainer}>
      {renderMark()}
      <View style={styles.horizontalText}>
        <Text
          style={[
            styles.wordmark,
            {
              color: colors.text,
              fontSize: wordmarkFontSize,
              lineHeight: Math.round(wordmarkFontSize * 1.15),
            },
          ]}>
          daytile
        </Text>
        {showTagline ? (
          <Text style={[styles.tagline, { color: colors.muted, fontSize: taglineFontSize }]}>
            Small steps, every day
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  horizontalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  horizontalText: {
    gap: 1,
  },
  stackedContainer: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  wordmark: {
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  tagline: {
    fontWeight: '400',
  },
});
