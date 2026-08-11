/**
 * Color-coded difficulty chip (plan §3 line 317, §5 lines 656-660;
 * file tree p.98).
 *
 * Renders the hike difficulty (Easy/Moderate/Hard/Expert) as a compact,
 * color-coded pill so difficulty is scannable at a glance in lists and
 * detail screens. Color is never the sole indicator — the text label is
 * always present (accessibility rule, plan §5 line 565).
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Difficulty } from '../types/hike';
import { colors, difficultyBadgeColors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface DifficultyBadgeProps {
  /** The difficulty to display. */
  difficulty: Difficulty;
}

export const DifficultyBadge = ({ difficulty }: DifficultyBadgeProps) => {
  const backgroundColor = difficultyBadgeColors[difficulty];

  return (
    <View
      style={[styles.badge, { backgroundColor }]}
      accessibilityLabel={`Difficulty: ${difficulty}`}
    >
      <Text style={styles.label}>{difficulty}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 6,
  },
  label: {
    ...typography.labelSmall,
    color: colors.onPrimary,
    fontWeight: '700',
    fontSize: 11,
    letterSpacing: 0.5,
  },
});
