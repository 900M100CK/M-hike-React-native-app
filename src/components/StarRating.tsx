/**
 * Five-star trail condition rating.
 *
 * Editable by default (AddHikeScreen) or readonly (HikeDetailScreen,
 * HikeCard). Renders a swipable/tappable star row via react-native-ratings
 * plus a text label ("Good", "Excellent", ...) once a value is set so the
 * rating is never conveyed by color/glyphs alone (accessibility rule, plan
 * §5 line 565).
 */
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

const LABELS = ['Very Poor', 'Poor', 'Fair', 'Good', 'Excellent'];

interface StarRatingProps {
  /** Current rating (1-5), or undefined/null when unset. */
  value?: number | null;
  /** Reports the new rating when the user changes it (editable mode). */
  onChange?: (value: number) => void;
  /** Disable editing and render read-only stars. */
  readonly?: boolean;
  /** Custom star size in pixels (default: 28). */
  size?: number;
}

export const StarRating = ({
  value,
  onChange,
  readonly = false,
  size = 34,
}: StarRatingProps) => {
  const ratingValue = value ?? 0;
  const label = ratingValue > 0 ? LABELS[ratingValue - 1] : null;

  const handlePress = (starIndex: number) => {
    if (!readonly && onChange) {
      onChange(starIndex);
    }
  };

  return (
    <View
      style={styles.container}
      accessibilityLabel={`Rating: ${label ?? 'Not rated'}`}
    >
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = star <= ratingValue;
          return (
            <Pressable
              key={star}
              disabled={readonly}
              onPress={() => handlePress(star)}
              style={({ pressed }) => [
                styles.starButton,
                pressed && !readonly && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${star} star${star > 1 ? 's' : ''}`}
            >
              <View style={[styles.starBox, { width: size, height: size }]}>
                <Ionicons
                  name={isFilled ? 'star' : 'star-outline'}
                  size={size}
                  color={isFilled ? '#FFD700' : '#94A3B8'}
                />
              </View>
            </Pressable>
          );
        })}
      </View>

      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  starButton: {
    padding: 2,
  },
  starBox: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 1.15 }],
  },
});
