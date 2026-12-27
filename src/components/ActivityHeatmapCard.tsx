/**
 * Reusable 5-level Activity Heatmap Card supporting both Habits and Goals ramps.
 * Includes pinned row labels, horizontal scrolling for month/year ranges,
 * bottom-right legend, and interactive floating tap tooltip.
 */

import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { type HeatmapLevels, Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { HeatmapLevel, HeatmapRow } from '@/types';

const LABEL_COLUMN_WIDTH = 86;
const WEEK_TILE_GAP = 5;
const COMPACT_TILE_SIZE = 20;
const COMPACT_TILE_GAP = 4;

interface SelectedCell {
  rowId: string;
  rowIndex: number;
  colIndex: number;
  label: string;
  level: HeatmapLevel;
}

export interface ActivityHeatmapCardProps {
  rows: readonly HeatmapRow[];
  columns: readonly string[];
  levels: HeatmapLevels;
  scrollable?: boolean;
}

export function ActivityHeatmapCard({
  rows,
  columns,
  levels,
  scrollable = false,
}: ActivityHeatmapCardProps) {
  const { colors, isDark } = useAppTheme();
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);

  useEffect(() => {
    setSelectedCell(null);
  }, [columns.length, rows.length]);

  const handleTilePress = (
    row: HeatmapRow,
    rowIndex: number,
    colIndex: number,
    level: HeatmapLevel
  ) => {
    setSelectedCell((prev) => {
      if (prev && prev.rowId === row.id && prev.colIndex === colIndex) {
        return null;
      }
      return { rowId: row.id, rowIndex, colIndex, label: row.label, level };
    });
  };

  const tooltipBg = isDark ? colors.background : colors.text;
  const tooltipText = isDark ? colors.text : colors.card;

  const renderGridContent = () => (
    <View style={scrollable ? styles.scrollableGrid : styles.fullWidthGrid}>
      {/* Day / Bucket Header */}
      <View style={[styles.headerRow, scrollable ? styles.compactGap : styles.weekGap]}>
        {columns.map((col, colIndex) => (
          <View
            key={`col-head-${colIndex}`}
            style={scrollable ? styles.compactHeaderCell : styles.weekCell}>
            <Text style={[styles.colHeaderText, { color: colors.muted }]} numberOfLines={1}>
              {col}
            </Text>
          </View>
        ))}
      </View>

      {/* Tile Rows */}
      {rows.map((row, rowIndex) => (
        <View
          key={row.id}
          style={[styles.tileRow, scrollable ? styles.compactGap : styles.weekGap]}>
          {row.levels.map((level, colIndex) => {
            const isSelected =
              selectedCell?.rowId === row.id && selectedCell.colIndex === colIndex;
            return (
              <Pressable
                key={`${row.id}-cell-${colIndex}`}
                accessibilityRole="button"
                accessibilityLabel={`${row.label}: level ${level} of 4`}
                onPress={() => handleTilePress(row, rowIndex, colIndex, level)}
                style={[
                  scrollable ? styles.compactTile : styles.weekTile,
                  {
                    backgroundColor: levels[level],
                    borderColor: isSelected ? colors.text : 'transparent',
                    borderWidth: isSelected ? 1.5 : 0,
                  },
                ]}
              />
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
        {/* Pinned left labels */}
        <View style={styles.labelsColumn}>
          <View style={styles.labelHeaderSpacer} />
          {rows.map((row) => (
            <View
              key={`label-${row.id}`}
              style={scrollable ? styles.compactLabelCell : styles.weekLabelCell}>
              <Text style={[styles.rowLabel, { color: colors.text }]} numberOfLines={1}>
                {row.label}
              </Text>
            </View>
          ))}
        </View>

        {/* Heatmap columns */}
        <View style={styles.gridArea}>
          {scrollable ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {renderGridContent()}
            </ScrollView>
          ) : (
            renderGridContent()
          )}
        </View>
      </View>

      {/* Interactive Floating Tooltip */}
      {selectedCell ? (
        <View style={styles.tooltipAnchor} pointerEvents="none">
          <View
            style={[
              styles.tooltipBadge,
              {
                backgroundColor: tooltipBg,
                borderColor: colors.border,
              },
            ]}>
            <Text style={[styles.tooltipText, { color: tooltipText }]}>
              {selectedCell.label}: level {selectedCell.level} of 4
            </Text>
          </View>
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
    gap: WEEK_TILE_GAP,
  },
  labelHeaderSpacer: {
    height: 18,
  },
  weekLabelCell: {
    height: 30,
    justifyContent: 'center',
  },
  compactLabelCell: {
    height: COMPACT_TILE_SIZE,
    justifyContent: 'center',
  },
  rowLabel: {
    ...Typography.caption,
    fontWeight: '600',
  },
  gridArea: {
    flex: 1,
  },
  fullWidthGrid: {
    gap: WEEK_TILE_GAP,
  },
  scrollableGrid: {
    gap: COMPACT_TILE_GAP,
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
  weekGap: {
    gap: WEEK_TILE_GAP,
  },
  compactGap: {
    gap: COMPACT_TILE_GAP,
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
  },
  compactHeaderCell: {
    width: COMPACT_TILE_SIZE,
    alignItems: 'center',
  },
  colHeaderText: {
    ...Typography.caption,
    fontSize: 11,
  },
  weekTile: {
    flex: 1,
    height: 30,
    borderRadius: Radius.sm + 1,
  },
  compactTile: {
    width: COMPACT_TILE_SIZE,
    height: COMPACT_TILE_SIZE,
    borderRadius: Radius.sm - 1,
  },
  tooltipAnchor: {
    position: 'absolute',
    top: '42%',
    left: LABEL_COLUMN_WIDTH,
    right: Spacing.three,
    alignItems: 'center',
  },
  tooltipBadge: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingVertical: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.two + Spacing.half,
  },
  tooltipText: {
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
