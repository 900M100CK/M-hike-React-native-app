/**
 * Observation Card component (plan §2 line 97, §4 line 335).
 *
 * Renders an observation item showing time, title, comment, step count badge,
 * temperature celsius, photo thumbnail, and delete action button.
 */
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import type { Observation } from '../types';

interface ObservationCardProps {
  observation: Observation;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const ObservationCard = ({ observation, onEdit, onDelete }: ObservationCardProps) => {
  return (
    <View style={styles.card}>
      {observation.photoUri ? (
        <Image source={{ uri: observation.photoUri }} style={styles.photo} />
      ) : null}

      <View style={styles.body}>
        <View style={styles.header}>
          <Text style={styles.title}>{observation.title}</Text>
          <Text style={styles.time}>{observation.obsTime}</Text>
        </View>

        {observation.comment ? (
          <Text style={styles.comment}>{observation.comment}</Text>
        ) : null}

        <View style={styles.metaRow}>
          {observation.stepCount != null ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{observation.stepCount} steps</Text>
            </View>
          ) : null}

          {observation.temperatureCelsius != null ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{observation.temperatureCelsius}°C</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.actions}>
        {onEdit ? (
          <Pressable
            onPress={onEdit}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Edit observation ${observation.title}`}
          >
            <Text style={styles.editButtonText}>✎</Text>
          </Pressable>
        ) : null}
        {onDelete ? (
          <Pressable
            onPress={onDelete}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Delete observation ${observation.title}`}
          >
            <Text style={styles.deleteButtonText}>×</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.lg,
    padding: spacing.md,
  },
  photo: {
    width: 64,
    height: 64,
    borderRadius: spacing.sm,
    backgroundColor: colors.surfaceVariant,
  },
  body: {
    flex: 1,
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    ...typography.titleSmall,
    color: colors.onSurface,
    flexShrink: 1,
  },
  time: {
    ...typography.bodySmall,
    color: colors.onSurfaceVariant,
  },
  comment: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  badge: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  badgeText: {
    ...typography.labelSmall,
    color: colors.onSurfaceVariant,
  },
  actions: {
    gap: spacing.sm,
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButtonText: {
    ...typography.titleMedium,
    color: colors.primary,
  },
  deleteButtonText: {
    ...typography.titleMedium,
    color: colors.error,
  },
  pressed: {
    opacity: 0.7,
  },
});
