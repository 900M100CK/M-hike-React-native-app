/**
 * Hike detail (plan §5 lines 684, 709-718; Feature B+C lines 332-336).
 *
 * Shows the full record for one hike: info card, action buttons (View Map ->
 * HikeMap, Edit Hike -> AddHike in edit mode), photo, duration (estimated +
 * actual + delta), weather, trail rating (readonly StarRating), then the
 * observations list. Observations load from the zustand observationStore
 * (getObservationsForHike, plan line 292) and render inside the outer
 * ScrollView via an inner FlatList with scrollEnabled={false} (plan line
 * 333). Each observation card shows time, title, comment, a step-count
 * badge, temperature and a photo thumbnail (plan line 335). Individual
 * observations can be deleted from a trailing icon button; deleting the
 * hike cascades at the SQLite level (ON DELETE CASCADE, plan line 338).
 *
 * Data fallback: the hike is resolved from the shared hikeStore first and,
 * when absent (e.g. deep link), loaded directly via getHikeById.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { DifficultyBadge } from '../components/DifficultyBadge';
import { EmptyState } from '../components/EmptyState';
import { ObservationCard } from '../components/ObservationCard';
import { StarRating } from '../components/StarRating';
import { getDatabase } from '../database/db';
import { getHikeById } from '../database/queries';
import type { RootStackParamList } from '../navigation/types';
import { generateAndShareHikePdf } from '../services/pdfService';
import { useHikeStore } from '../store/hikeStore';
import { useObservationStore } from '../store/observationStore';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import type { Hike, Observation } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'HikeDetail'>;

const formatMinutes = (minutes: number): string => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

export default function HikeDetailScreen({ navigation, route }: Props) {
  const { hikeId, isOnline, publicHike } = route.params;

  const hikes = useHikeStore((s) => s.hikes);
  const hike = isOnline ? null : (hikes.find((h) => h.id === hikeId) ?? null);
  const [fallback, setFallback] = useState<Hike | null>(null);

  const localObservations = useObservationStore((s) => s.observations);
  const obsLoading = isOnline ? false : useObservationStore((s) => s.loading);
  const obsError = isOnline ? null : useObservationStore((s) => s.error);
  const loadObservations = useObservationStore((s) => s.loadObservations);
  const deleteObservation = useObservationStore((s) => s.deleteObservation);

  const resolvedHike = isOnline ? (publicHike as Hike) : (hike ?? fallback);
  const observations = isOnline 
    ? (publicHike?.observations || []) 
    : localObservations;

  useEffect(() => {
    if (isOnline || hike != null) {
      return;
    }
    let cancelled = false;
    getDatabase()
      .then((db) => getHikeById(db, hikeId))
      .then((row) => {
        if (!cancelled) {
          setFallback(row);
        }
      })
      .catch(() => {
        // Keep the loading state; the store refresh covers most cases.
      });
    return () => {
      cancelled = true;
    };
  }, [hike, hikeId, isOnline]);

  useEffect(() => {
    if (isOnline) return;
    loadObservations(hikeId);
    return () => {
      useObservationStore.getState().clearObservations();
    };
  }, [hikeId, loadObservations, isOnline]);

  useEffect(() => {
    if (resolvedHike) {
      navigation.setOptions({ title: resolvedHike.name });
    }
  }, [navigation, resolvedHike]);

  const [exportingPdf, setExportingPdf] = useState(false);

  const handleExportPdf = async () => {
    if (!resolvedHike || exportingPdf) return;
    setExportingPdf(true);
    try {
      await generateAndShareHikePdf(resolvedHike, observations);
    } catch (e: any) {
      Alert.alert('PDF Export Failed', e.message || 'Could not generate PDF report.');
    } finally {
      setExportingPdf(false);
    }
  };

  const confirmDeleteObservation = (obs: Observation) => {
    Alert.alert('Delete observation?', `"${obs.title}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteObservation(obs.id).catch((e) => {
            Alert.alert('Delete failed', e instanceof Error ? e.message : String(e));
          });
        },
      },
    ]);
  };

  if (resolvedHike == null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const hikeData = resolvedHike;

  const estimatedMin = hikeData.estimatedDurationMin || 0;
  const actualMin = hikeData.actualDurationMin || 0;
  let durationLabel = '—';
  if (actualMin > 0) {
    if (estimatedMin > 0) {
      const delta = actualMin - estimatedMin;
      if (delta === 0) {
        durationLabel = 'On schedule';
      } else if (delta > 0) {
        durationLabel = `+${formatMinutes(delta)} over estimate`;
      } else {
        durationLabel = `${formatMinutes(-delta)} under estimate`;
      }
    }
  }

  const renderObservation = ({ item }: { item: Observation }) => (
    <ObservationCard
      observation={item}
      onEdit={isOnline ? undefined : () => navigation.navigate('AddObservation', { hikeId: hikeData.id, obsId: item.id })}
      onDelete={isOnline ? undefined : () => confirmDeleteObservation(item)}
    />
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.hikeName}>{hikeData.name}</Text>
        {isOnline && (publicHike as any)?.authorEmail ? (
          <InfoRow label="Posted By" value={(publicHike as any).authorEmail} />
        ) : null}
        <InfoRow label="Location" value={hikeData.location || '—'} />
        <InfoRow label="Date" value={hikeData.date} />
        <InfoRow
          label="Parking"
          value={hikeData.parkingAvailable ? 'Available' : 'Not available'}
        />
        <InfoRow label="Length" value={`${hikeData.lengthKm} km`} />
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Difficulty</Text>
          <DifficultyBadge difficulty={hikeData.difficulty} />
        </View>
        {hikeData.description ? (
          <Text style={styles.description}>{hikeData.description}</Text>
        ) : null}
      </View>

      <View style={styles.actionRow}>
        <Pressable
          onPress={() => {
            if (isOnline) {
              navigation.navigate('HikeMap', {
                hikeId: hikeData.id,
                isOnline: true,
                latitude: hikeData.latitude,
                longitude: hikeData.longitude,
                name: hikeData.name,
              });
            } else {
              navigation.navigate('HikeMap', { hikeId: hikeData.id });
            }
          }}
          style={({ pressed }) => [styles.outlinedButton, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="View map"
        >
          <Text style={styles.outlinedButtonText}>View Map</Text>
        </Pressable>
        {!isOnline && (
          <Pressable
            onPress={() => navigation.navigate('AddHike', { hikeId: hikeData.id })}
            style={({ pressed }) => [styles.outlinedButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Edit hike"
          >
            <Text style={styles.outlinedButtonText}>Edit Hike</Text>
          </Pressable>
        )}
        <Pressable
          onPress={handleExportPdf}
          disabled={exportingPdf}
          style={({ pressed }) => [styles.outlinedButton, (pressed || exportingPdf) && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Export PDF"
        >
          {exportingPdf ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Text style={styles.outlinedButtonText}>Export PDF</Text>
          )}
        </Pressable>
      </View>

      {hikeData.photoUri ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Photo</Text>
          <Image source={{ uri: hikeData.photoUri }} style={styles.photo} />
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Duration</Text>
        <InfoRow label="Estimated" value={formatMinutes(estimatedMin)} />
        <InfoRow
          label="Actual"
          value={actualMin > 0 ? formatMinutes(actualMin) : '—'}
        />
        <InfoRow label="Delta" value={durationLabel} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Weather</Text>
        <InfoRow
          label="Condition"
          value={hikeData.weatherCondition ?? 'Not recorded'}
        />
        {hikeData.weatherNotes ? (
          <Text style={styles.notes}>{hikeData.weatherNotes}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Trail Rating</Text>
        <StarRating value={hikeData.trailRating} readonly />
        {hikeData.trailNotes ? (
          <Text style={styles.notes}>{hikeData.trailNotes}</Text>
        ) : null}
      </View>

      <View style={styles.obsHeader}>
        <Text style={styles.obsHeaderTitle}>Observations</Text>
        {!isOnline && (
          <Pressable
            onPress={() => navigation.navigate('AddObservation', { hikeId: hikeData.id })}
            style={({ pressed }) => [styles.addObsButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Add observation"
          >
            <Text style={styles.addObsButtonText}>+ Add</Text>
          </Pressable>
        )}
      </View>

      {obsLoading && observations.length === 0 ? (
        <View style={styles.centerInline}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : null}

      {obsError != null && observations.length === 0 ? (
        <Text style={styles.errorText}>{obsError}</Text>
      ) : null}

      <FlatList
        data={observations}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderObservation}
        scrollEnabled={false}
        contentContainerStyle={styles.obsList}
        ListEmptyComponent={
          !obsLoading && obsError == null ? (
            <EmptyState message="No observations yet." icon="eye" />
          ) : null
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  hikeName: {
    ...typography.titleLarge,
    color: colors.onSurface,
    marginBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.titleMedium,
    color: colors.onSurface,
    marginBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  infoLabel: {
    ...typography.bodySmall,
    color: colors.onSurfaceVariant,
  },
  infoValue: {
    ...typography.bodyMedium,
    color: colors.onSurface,
    flexShrink: 1,
    textAlign: 'right',
  },
  description: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
    marginTop: spacing.sm,
  },
  notes: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
    marginTop: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  outlinedButton: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  outlinedButtonText: {
    ...typography.labelLarge,
    color: colors.primary,
  },
  pressed: {
    opacity: 0.7,
  },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceVariant,
  },
  obsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  obsHeaderTitle: {
    ...typography.titleMedium,
    color: colors.onSurface,
  },
  addObsButton: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  addObsButtonText: {
    ...typography.labelLarge,
    color: colors.onPrimary,
  },
  obsList: {
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  observationCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.lg,
    padding: spacing.md,
  },
  observationPhoto: {
    width: 64,
    height: 64,
    borderRadius: spacing.sm,
    backgroundColor: colors.surfaceVariant,
  },
  observationBody: {
    flex: 1,
    gap: spacing.xs,
  },
  observationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  observationTitle: {
    ...typography.titleSmall,
    color: colors.onSurface,
    flexShrink: 1,
  },
  observationTime: {
    ...typography.bodySmall,
    color: colors.onSurfaceVariant,
  },
  observationComment: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
  },
  observationMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  metaBadge: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  metaBadgeText: {
    ...typography.labelSmall,
    color: colors.onSurfaceVariant,
  },
  deleteButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    ...typography.labelLarge,
    color: colors.error,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  centerInline: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  errorText: {
    ...typography.bodyMedium,
    color: colors.error,
    textAlign: 'center',
    padding: spacing.lg,
  },
});
