/**
 * Reusable 5-level Activity Heatmap Card supporting:
 * - `1 week` full-width daily grid (M–S)
 * - `1 month` horizontally scrollable daily grid
 * - `1 year` GitHub-style horizontally scrollable 52/53-week grid (Jan–Dec)
 *
 * Keeps row labels pinned on the left with `overflow: 'hidden'` on the scroll
 * region, auto-scrolls to the latest weeks/days, and shows exact details in a
 * clean non-overlapping bar right below the grid when any tile is tapped.
 */

import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { type HeatmapLevels, Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { HeatmapLevel, HeatmapRow } from '@/types';

const LABEL_COLUMN_WIDTH = 96;
const WEEK_TILE_GAP = 5;
const MONTH_TILE_SIZE = 20;
const MONTH_TILE_GAP = 4;
const YEAR_TILE_SIZE = 15;
const YEAR_TILE_GAP = 4;

interface SelectedCell {
  rowId: string;
  colIndex: number;
  detail: string;
}

export interface ActivityHeatmapCardProps {
  rows: readonly HeatmapRow[];
  columns: readonly string[];
  levels: HeatmapLevels;
  variant?: 'week' | 'month' | 'year';
  showCompletionBadges?: boolean;
  resetKey?: string;
}

export function ActivityHeatmapCard({
  rows,
  columns,
  levels,
  variant = 'week',
  showCompletionBadges = false,
  resetKey,
}: ActivityHeatmapCardProps) {
  const colors = useThemeColors();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);

  const isScrollable = variant !== 'week';
  const tileSize = variant === 'year' ? YEAR_TILE_SIZE : MONTH_TILE_SIZE;
  const tileGap = variant === 'year' ? YEAR_TILE_GAP : MONTH_TILE_GAP;
  const isYear = variant === 'year';

  useEffect(() => {
    setSelectedCell(null);
  }, [resetKey, variant, columns.length, rows.length]);

  const handleTilePress = (
    row: HeatmapRow,
    colIndex: number,
    level: HeatmapLevel
  ) => {
    const detail = row.details[colIndex] ?? `${row.label}: level ${level} of 4`;
    setSelectedCell((prev) => {
      if (prev && prev.rowId === row.id && prev.colIndex === colIndex) {
        return null;
      }
      return { rowId: row.id, colIndex, detail };
    });
  };

  const renderGridContent = () => (
    <View
      style={[
        isScrollable ? styles.scrollableGrid : styles.fullWidthGrid,
        { gap: isScrollable ? tileGap : WEEK_TILE_GAP },
      ]}>
      {/* Column Header (Day letters, Day numbers, or Jan–Dec month names) */}
      <View
        style={[
          styles.headerRow,
          { gap: isScrollable ? tileGap : WEEK_TILE_GAP },
        ]}>
        {columns.map((col, colIndex) => (
          <View
            key={`col-head-${colIndex}`}
            style={
              isScrollable
                ? [styles.compactHeaderCell, { width: tileSize }]
                : styles.weekCell
            }>
            {col ? (
              <Text
                style={[
                  styles.colHeaderText,
                  isYear && styles.monthHeaderText,
                  { color: colors.muted },
                ]}
                numberOfLines={1}>
                {col}
              </Text>
            ) : null}
          </View>
        ))}
      </View>

      {/* Tile Rows */}
      {rows.map((row) => (
        <View
          key={row.id}
          style={[
            styles.tileRow,
            { gap: isScrollable ? tileGap : WEEK_TILE_GAP },
          ]}>
          {row.levels.map((level, colIndex) => {
            const isSelected =
              selectedCell?.rowId === row.id && selectedCell.colIndex === colIndex;
            const showBadge =
              showCompletionBadges && Boolean(row.completionFlags?.[colIndex]);
            const badgeFontSize = variant === 'year' ? 9 : variant === 'month' ? 11 : 14;
            const badgeLineHeight =
              variant === 'year' ? YEAR_TILE_SIZE : variant === 'month' ? MONTH_TILE_SIZE : 20;

            return (
              <Pressable
                key={`${row.id}-cell-${colIndex}`}
                accessibilityRole="button"
                accessibilityLabel={
                  row.details[colIndex] ?? `${row.label}: level ${level} of 4`
                }
                hitSlop={isYear ? 2 : 0}
                onPress={() => handleTilePress(row, colIndex, level)}
                style={[
                  styles.tileBase,
                  isScrollable
                    ? [
                        styles.compactTile,
                        {
                          width: tileSize,
                          height: tileSize,
                          borderRadius: isYear ? 4 : 5,
                        },
                      ]
                    : styles.weekTile,
                  {
                    backgroundColor: showBadge ? levels[4] : levels[level],
                    borderColor: isSelected ? colors.text : 'transparent',
                    borderWidth: isSelected ? 1.75 : 0,
                  },
                ]}>
                {showBadge ? (
                  <Text
                    style={[
                      styles.completionEmoji,
                      { fontSize: badgeFontSize, lineHeight: badgeLineHeight },
                    ]}>
                    {'\u{1F389}'}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );

  return (
    <Pressable
      onPress={() => {
        if (selectedCell) setSelectedCell(null);
      }}
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      <View style={styles.matrixRow}>
        {/* Fixed Left Label Column */}
        <View
          style={[
            styles.labelsColumn,
            { gap: isScrollable ? tileGap : WEEK_TILE_GAP },
          ]}>
          <View style={styles.labelHeaderSpacer} />
          {rows.map((row) => (
            <View
              key={`label-${row.id}`}
              style={{
                height: isScrollable ? tileSize : 30,
                justifyContent: 'center',
              }}>
              <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
                {row.label}
              </Text>
            </View>
          ))}
        </View>

        {/* Scrollable Right Grid (clipped so tiles never bleed behind labels) */}
        <View style={styles.gridArea}>
          {isScrollable ? (
            <ScrollView
              ref={scrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onContentSizeChange={() => {
                scrollRef.current?.scrollToEnd({ animated: false });
              }}>
              {renderGridContent()}
            </ScrollView>
          ) : (
            renderGridContent()
          )}
        </View>
      </View>

      {/* Clean non-overlapping detail bar below grid */}
      {selectedCell ? (
        <View
          style={[
            styles.detailBar,
            { backgroundColor: colors.background, borderColor: colors.border },
          ]}>
          <Text style={[styles.detailText, { color: colors.text }]}>
            {selectedCell.detail}
          </Text>
        </View>
      ) : null}

      {/* Bottom-right Legend */}
      <View style={styles.legendRow}>
        <Text style={[styles.legendText, { color: colors.muted }]}>Less</Text>
        <View style={styles.legendSquares}>
          {levels.map((color, index) => (
            <View
              key={`legend-${index}`}
              style={[styles.legendSquare, { backgroundColor: color }]}
            />
          ))}
        </View>
        <Text style={[styles.legendText, { color: colors.muted }]}>More</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + Spacing.half,
  },
  matrixRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  labelsColumn: {
    width: LABEL_COLUMN_WIDTH,
    paddingRight: Spacing.two,
  },
  labelHeaderSpacer: {
    height: 18,
  },
  rowLabel: {
    ...Typography.caption,
    fontWeight: '600',
  },
  gridArea: {
    flex: 1,
    overflow: 'hidden',
  },
  fullWidthGrid: {},
  scrollableGrid: {
    paddingRight: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    height: 18,
    alignItems: 'center',
  },
  tileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
  },
  compactHeaderCell: {
    alignItems: 'flex-start',
    overflow: 'visible',
  },
  colHeaderText: {
    ...Typography.caption,
    fontSize: 11,
    lineHeight: 14,
  },
  monthHeaderText: {
    minWidth: 28,
    fontWeight: '500',
  },
  tileBase: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  completionEmoji: {
    textAlign: 'center',
  },
  weekTile: {
    flex: 1,
    height: 30,
    borderRadius: Radius.sm + 1,
  },
  compactTile: {},
  detailBar: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two + Spacing.half,
  },
  detailText: {
    ...Typography.caption,
    fontWeight: '600',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.one + Spacing.half,
  },
  legendSquares: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  legendSquare: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    ...Typography.caption,
    fontSize: 11,
  },
});
