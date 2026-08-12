/**
 * FlatList card for a hike (plan §3 line 317, §5 lines 656-660, 701-707;
 * file tree p.98).
 *
 * Layout: 64x64px rounded photo thumbnail on the left (placeholder icon when
 * missing), name + location/date on the right, a trailing delete action, and
 * a bottom meta row with DifficultyBadge, parking availability icon, compact
 * StarRating, and length in km. The whole card is touchable and reports
 * presses upward via onPress (the parent navigates to HikeDetailScreen).
 */
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from 'react-native-paper';
import type { Hike } from '../types/hike';
import { DifficultyBadge } from './DifficultyBadge';
import { StarRating } from './StarRating';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface HikeCardProps {
  /** The hike to display. */
  hike: Hike;
  /** Fired when the card is pressed (navigate to detail). */
  onPress: () => void;
  /** Fired when the trailing delete action is pressed. */
  onDelete?: () => void;
  /** Fired when the publish action is pressed. */
  onPublish?: () => void;
  /** Author email when shown on public feed. */
  authorEmail?: string;
}

export const HikeCard = ({ hike, onPress, onDelete, onPublish, authorEmail }: HikeCardProps) => {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityLabel={hike.name}
    >
      <View style={styles.headerRow}>
        {hike.photoUri ? (
          <Image
            source={{ uri: hike.photoUri }}
            style={styles.photo}
            resizeMode="cover"
            accessibilityLabel="Hike photo"
          />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Icon source="image-outline" size={24} color={colors.outline} />
          </View>
        )}

        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={1}>
              {hike.name}
            </Text>
            <DifficultyBadge difficulty={hike.difficulty} />
          </View>
          {authorEmail ? (
            <Text style={styles.authorText} numberOfLines={1}>
              By: {authorEmail}
            </Text>
          ) : (
            <Text style={styles.subtitle} numberOfLines={1}>
              {hike.location} · {hike.date}
            </Text>
          )}
        </View>

        {onPublish ? (
          <Pressable
            onPress={onPublish}
            style={({ pressed }) => [
              styles.publishButton,
              pressed && styles.publishPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Publish hike"
          >
            <Icon source="share-variant-outline" size={20} color={colors.primary} />
          </Pressable>
        ) : null}

        {onDelete ? (
          <Pressable
            onPress={onDelete}
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && styles.deletePressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Delete hike"
          >
            <Icon source="trash-can-outline" size={20} color={colors.onSurfaceVariant} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaLeft}>
          <View
            accessibilityRole="image"
            accessibilityLabel={
              hike.parkingAvailable ? 'Parking available' : 'No parking'
            }
          >
            <Icon
              source={hike.parkingAvailable ? 'parking' : 'car-off'}
              size={16}
              color={colors.onSurfaceVariant}
            />
          </View>
          {hike.trailRating ? (
            <StarRating value={hike.trailRating} readonly size={18} />
          ) : null}
        </View>
        <Text style={styles.lengthText}>{hike.lengthKm} km</Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: spacing.lg,
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    elevation: 2,
    shadowColor: colors.onSurface,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cardPressed: {
    opacity: 0.7,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  photo: {
    width: 64,
    height: 64,
    borderRadius: spacing.md,
    backgroundColor: colors.surfaceVariant,
  },
  photoPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: spacing.md,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  name: {
    ...typography.titleMedium,
    color: colors.onSurface,
    flex: 1,
  },
  subtitle: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
  },
  deleteButton: {
    padding: spacing.xs,
    borderRadius: spacing.sm,
  },
  deletePressed: {
    backgroundColor: colors.surfaceVariant,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  lengthText: {
    ...typography.labelLarge,
    color: colors.primary,
    fontWeight: '700',
  },
  publishButton: {
    padding: spacing.xs,
    borderRadius: spacing.sm,
  },
  publishPressed: {
    backgroundColor: colors.surfaceVariant,
  },
  authorText: {
    ...typography.bodyMedium,
    color: colors.primary,
    fontWeight: '500',
  },
});
