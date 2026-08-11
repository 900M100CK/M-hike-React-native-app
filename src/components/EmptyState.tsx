/**
 * Centered empty-state placeholder (plan §2 line 103, §3 line 318).
 *
 * Shows a large illustration icon above a short message. Used when a list has
 * no rows (empty hike list, plan §3 line 318 / §5 line 733) and when a detail
 * screen has no child records (no observations, plan §5 line 719).
 */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from 'react-native-paper';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface EmptyStateProps {
  /** Message under the illustration. */
  message?: string;
  /** Material icon name for the illustration. */
  icon?: string;
}

export const EmptyState = ({
  message = 'No hikes yet — tap + to add your first hike',
  icon = 'hiking',
}: EmptyStateProps) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconWrapper}>
        <Icon source={icon} size={64} color={colors.outline} />
      </View>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  iconWrapper: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
  },
});
