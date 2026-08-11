/**
 * Add Observation Screen (plan §4 Feature C lines 325-331, §5 line 686).
 *
 * Form for capturing a hike observation:
 * - Required: Title, Time (HH:mm defaults to current time)
 * - Optional: Comment, Step count, Photo (PhotoCapture), Temperature °C
 * - Auto-fill weather: calls fetchDetailedWeather() on mount to pre-fill temperature.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { FormField } from '../components/FormField';
import { PhotoCapture } from '../components/PhotoCapture';
import type { RootStackParamList } from '../navigation/types';
import { fetchDetailedWeather } from '../services/weatherService';
import { useObservationStore } from '../store/observationStore';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { captureCurrentLocation } from '../utils/imageUtils';

type Props = NativeStackScreenProps<RootStackParamList, 'AddObservation'>;

const getFormattedCurrentTime = (): string => {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
};

export default function AddObservationScreen({ navigation, route }: Props) {
  const { hikeId, obsId } = route.params;
  const isEditing = obsId != null;

  const observations = useObservationStore((s) => s.observations);
  const existingObs = isEditing ? observations.find((o) => o.id === obsId) : null;

  const addObservation = useObservationStore((s) => s.addObservation);
  const updateObservation = useObservationStore((s) => s.updateObservation);

  const [title, setTitle] = useState(existingObs?.title ?? '');
  const [obsTime, setObsTime] = useState(existingObs?.obsTime ?? getFormattedCurrentTime());
  const [comment, setComment] = useState(existingObs?.comment ?? '');
  const [stepCount, setStepCount] = useState(existingObs?.stepCount?.toString() ?? '');
  const [temperatureCelsius, setTemperatureCelsius] = useState(existingObs?.temperatureCelsius?.toString() ?? '');
  const [photoUri, setPhotoUri] = useState<string | null>(existingObs?.photoUri ?? null);

  const [weatherLoading, setWeatherLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Auto-fill weather on mount
  useEffect(() => {
    if (isEditing) {
      setWeatherLoading(false);
      return;
    }
    let cancelled = false;
    async function loadWeather() {
      try {
        const coords = await captureCurrentLocation();
        const lat = coords?.latitude ?? 21.0285; // Hanoi fallback
        const lon = coords?.longitude ?? 105.8542;
        const weather = await fetchDetailedWeather(lat, lon);
        if (!cancelled && weather.temperature != null) {
          setTemperatureCelsius(weather.temperature.toString());
        }
      } catch {
        // Silently ignore weather fetch failure
      } finally {
        if (!cancelled) setWeatherLoading(false);
      }
    }
    loadWeather();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) {
      newErrors.title = 'Observation title is required.';
    }

    if (!obsTime.trim()) {
      newErrors.obsTime = 'Time is required (e.g. 14:30).';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const steps = stepCount.trim() ? parseInt(stepCount, 10) : undefined;
    const temp = temperatureCelsius.trim() ? parseFloat(temperatureCelsius) : undefined;

    try {
      const payload = {
        hikeId,
        title: title.trim(),
        obsTime: obsTime.trim(),
        comment: comment.trim() || undefined,
        stepCount: isNaN(steps!) ? undefined : steps,
        temperatureCelsius: isNaN(temp!) ? undefined : temp,
        photoUri: photoUri || undefined,
      };

      if (isEditing) {
        await updateObservation(obsId, payload);
      } else {
        await addObservation(payload);
      }
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save observation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.headerTitle}>
          {isEditing ? 'Edit Observation' : 'Add Observation'}
        </Text>

        <View style={styles.section}>
          <FormField
            label="Title *"
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Wildlife sighting / Trail milestone"
            error={errors.title}
          />

          <FormField
            label="Time (HH:mm) *"
            value={obsTime}
            onChangeText={setObsTime}
            placeholder="HH:mm"
            error={errors.obsTime}
          />

          <FormField
            label="Comments / Notes"
            value={comment}
            onChangeText={setComment}
            placeholder="Describe what you observed..."
            multiline
            numberOfLines={3}
          />

          <FormField
            label="Step Count"
            value={stepCount}
            onChangeText={setStepCount}
            placeholder="e.g. 3500"
            keyboardType="number-pad"
          />

          <FormField
            label="Temperature (°C)"
            value={temperatureCelsius}
            onChangeText={setTemperatureCelsius}
            placeholder="e.g. 24.5"
            keyboardType="decimal-pad"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Observation Photo</Text>
          <PhotoCapture
            photoUri={photoUri}
            onPhotoChange={setPhotoUri}
            onBusyChange={setUploading}
          />
        </View>

        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleSubmit}
            disabled={submitting || uploading}
            style={({ pressed }) => [
              styles.submitButton,
              (pressed || submitting || uploading) && styles.pressed,
            ]}
          >
            {submitting ? (
              <ActivityIndicator color={colors.onPrimary} />
            ) : (
              <Text style={styles.submitButtonText}>
                {uploading ? 'Syncing Photo...' : 'Save Observation'}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  headerTitle: { ...typography.headlineSmall, color: colors.onSurface },
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: { ...typography.titleMedium, color: colors.primary },
  formGroup: { gap: spacing.xs },
  label: { ...typography.labelLarge, color: colors.onSurface },
  hintText: { ...typography.bodySmall, color: colors.onSurfaceVariant },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  buttonRow: { gap: spacing.md, marginTop: spacing.md },
  submitButton: {
    minHeight: 52,
    borderRadius: spacing.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: { ...typography.titleMedium, color: colors.onPrimary },
  cancelButton: {
    minHeight: 48,
    borderRadius: spacing.xl,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: { ...typography.labelLarge, color: colors.onSurface },
  pressed: { opacity: 0.7 },
});
