/**
 * Add & Edit Hike Screen (plan §4 Feature A lines 242-270, §5 lines 721-730).
 *
 * Supports both Create mode (route.params.hikeId is undefined) and Edit mode
 * (route.params.hikeId is passed).
 *
 * Features integrated:
 * - GPS Location via captureCurrentLocation()
 * - PhotoCapture component
 * - Auto-computed estimated duration via estimateMinutes() + actual duration input
 * - Weather condition, temperature, notes
 * - Editable StarRating + trail notes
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
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { FormField } from '../components/FormField';
import { PhotoCapture } from '../components/PhotoCapture';
import { StarRating } from '../components/StarRating';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { getDatabase } from '../database/db';
import { getHikeById } from '../database/queries';
import type { RootStackParamList } from '../navigation/types';
import { useHikeStore } from '../store/hikeStore';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import type { Difficulty, WeatherCondition } from '../types';
import { DIFFICULTY_OPTIONS, WEATHER_CONDITION_OPTIONS } from '../utils/constants';
import { estimateMinutes, formatMinutes } from '../utils/durationCalculator';
import { captureCurrentLocationDetails } from '../utils/imageUtils';
import { validateHikeInput } from '../utils/validation';

type Props = NativeStackScreenProps<RootStackParamList, 'AddHike'>;

export default function AddHikeScreen({ navigation, route }: Props) {
  const hikeId = route.params?.hikeId;
  const isEditMode = hikeId != null;

  const addHike = useHikeStore((s) => s.addHike);
  const updateHike = useHikeStore((s) => s.updateHike);
  const hikes = useHikeStore((s) => s.hikes);

  // Form State
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [parkingAvailable, setParkingAvailable] = useState<boolean | null>(null);
  const [lengthKm, setLengthKm] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');

  // Optional fields
  const [description, setDescription] = useState('');
  const [customField1, setCustomField1] = useState('');
  const [customField2, setCustomField2] = useState('');
  const [showExtras, setShowExtras] = useState(false);

  // Location, Photo, Duration, Weather & Rating fields
  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [actualDurationMin, setActualDurationMin] = useState('');
  const [estimatedDurationMin, setEstimatedDurationMin] = useState(0);

  const [weatherCondition, setWeatherCondition] = useState<WeatherCondition | undefined>(undefined);
  const [weatherNotes, setWeatherNotes] = useState('');
  const [trailRating, setTrailRating] = useState<number | undefined>(undefined);
  const [trailNotes, setTrailNotes] = useState('');

  // UI state
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Populate data in Edit Mode
  useEffect(() => {
    if (!isEditMode) return;

    const existing = hikes.find((h) => h.id === hikeId);
    if (existing) {
      populateForm(existing);
      setLoading(false);
    } else {
      getDatabase()
        .then((db) => getHikeById(db, hikeId!))
        .then((row) => {
          if (row) {
            populateForm(row);
          } else {
            Alert.alert('Error', 'Hike record not found.');
            navigation.goBack();
          }
        })
        .finally(() => setLoading(false));
    }
  }, [hikeId, isEditMode, hikes, navigation]);

  const populateForm = (h: any) => {
    setName(h.name);
    setLocation(h.location);
    setDate(h.date);
    setParkingAvailable(h.parkingAvailable);
    setLengthKm(h.lengthKm.toString());
    setDifficulty(h.difficulty);
    setDescription(h.description ?? '');
    setCustomField1(h.customField1 ?? '');
    setCustomField2(h.customField2 ?? '');
    if (h.customField1 || h.customField2) setShowExtras(true);
    setLatitude(h.latitude);
    setLongitude(h.longitude);
    setPhotoUri(h.photoUri ?? null);
    setActualDurationMin(h.actualDurationMin ? h.actualDurationMin.toString() : '');
    setWeatherCondition(h.weatherCondition);
    setWeatherNotes(h.weatherNotes ?? '');
    setTrailRating(h.trailRating);
    setTrailNotes(h.trailNotes ?? '');
  };

  // Recalculate estimated duration live
  useEffect(() => {
    const km = parseFloat(lengthKm);
    if (!isNaN(km) && km > 0) {
      const est = estimateMinutes(km, difficulty);
      setEstimatedDurationMin(est);
    } else {
      setEstimatedDurationMin(0);
    }
  }, [lengthKm, difficulty]);

  // GPS Capture
  const handleCaptureGps = async () => {
    setGpsLoading(true);
    try {
      const result = await captureCurrentLocationDetails();
      if (result.coords) {
        setLatitude(result.coords.latitude);
        setLongitude(result.coords.longitude);

        if (result.coords.address) {
          setLocation(result.coords.address);
        } else if (!location.trim()) {
          setLocation(`${result.coords.latitude.toFixed(4)}, ${result.coords.longitude.toFixed(4)}`);
        }

        Alert.alert(
          'Location Captured',
          result.coords.address
            ? `Location updated to:\n"${result.coords.address}"\n\nGPS: (${result.coords.latitude.toFixed(4)}, ${result.coords.longitude.toFixed(4)})`
            : `GPS Coordinates Captured:\nLat: ${result.coords.latitude.toFixed(4)}, Lon: ${result.coords.longitude.toFixed(4)}`
        );
      } else if (result.error === 'services_disabled') {
        Alert.alert(
          'Location Services Disabled',
          'GPS location services are turned off on your device. Please enable Location/GPS in settings and try again.'
        );
      } else if (result.error === 'permission_denied') {
        Alert.alert(
          'Location Permission Denied',
          'Unable to capture location without GPS permission. Please allow Location access in app settings.'
        );
      } else {
        Alert.alert(
          'Location Unavailable',
          'Unable to obtain GPS fix. Please ensure location services are enabled and try again.'
        );
      }
    } catch {
      Alert.alert('Error', 'Failed to acquire current location.');
    } finally {
      setGpsLoading(false);
    }
  };

  const handleSubmit = async () => {
    const km = parseFloat(lengthKm);
    const actualMin = parseInt(actualDurationMin, 10);

    const inputPayload = {
      name: name.trim(),
      location: location.trim(),
      date,
      parkingAvailable: parkingAvailable ?? (false as any),
      lengthKm: isNaN(km) ? 0 : km,
      difficulty,
      description: description.trim() || undefined,
      customField1: customField1.trim() || undefined,
      customField2: customField2.trim() || undefined,
      latitude,
      longitude,
      photoUri: photoUri || undefined,
      estimatedDurationMin,
      actualDurationMin: isNaN(actualMin) ? 0 : actualMin,
      weatherCondition,
      weatherNotes: weatherNotes.trim() || undefined,
      trailRating,
      trailNotes: trailNotes.trim() || undefined,
      isSynced: false,
    };

    const valResult = validateHikeInput(inputPayload);

    if (!valResult.valid) {
      const errMap: Record<string, string> = {};
      valResult.errors.forEach((err) => {
        if (err.toLowerCase().includes('name')) errMap.name = err;
        else if (err.toLowerCase().includes('location')) errMap.location = err;
        else if (err.toLowerCase().includes('date')) errMap.date = err;
        else if (err.toLowerCase().includes('parking')) errMap.parkingAvailable = err;
        else if (err.toLowerCase().includes('length')) errMap.lengthKm = err;
        else errMap.general = err;
      });
      setErrors(errMap);
      Alert.alert('Form Errors', valResult.errors.join('\n'));
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      if (isEditMode && hikeId) {
        const existing = hikes.find((h) => h.id === hikeId);
        await updateHike({
          ...existing,
          id: hikeId,
          name: name.trim(),
          location: location.trim(),
          date,
          parkingAvailable: parkingAvailable!,
          lengthKm: km,
          difficulty,
          description: description.trim() || undefined,
          customField1: customField1.trim() || undefined,
          customField2: customField2.trim() || undefined,
          latitude,
          longitude,
          photoUri: photoUri || undefined,
          estimatedDurationMin,
          actualDurationMin: isNaN(actualMin) ? 0 : actualMin,
          weatherCondition,
          weatherNotes: weatherNotes.trim() || undefined,
          trailRating,
          trailNotes: trailNotes.trim() || undefined,
          isSynced: false,
        });
      } else {
        await addHike({
          name: name.trim(),
          location: location.trim(),
          date,
          parkingAvailable: parkingAvailable!,
          lengthKm: km,
          difficulty,
          description: description.trim() || undefined,
          customField1: customField1.trim() || undefined,
          customField2: customField2.trim() || undefined,
          latitude,
          longitude,
          photoUri: photoUri || undefined,
          estimatedDurationMin,
          actualDurationMin: isNaN(actualMin) ? 0 : actualMin,
          weatherCondition,
          weatherNotes: weatherNotes.trim() || undefined,
          trailRating,
          trailNotes: trailNotes.trim() || undefined,
          isSynced: false,
        });
      }
      navigation.goBack();
    } catch (e: any) {
      Alert.alert('Save Failed', e.message || 'An error occurred while saving the hike.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.headerTitle}>
          {isEditMode ? 'Edit Hike Details' : 'Create New Hike'}
        </Text>

        {/* REQUIRED FIELDS SECTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Required Information</Text>

          <FormField
            label="Hike Name *"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Mount Snowdon Trail"
            error={errors.name}
          />

          <View style={styles.formGroup}>
            <View style={styles.labelHeaderRow}>
              <Text style={styles.label}>Location *</Text>
              <Pressable
                onPress={handleCaptureGps}
                disabled={gpsLoading}
                style={({ pressed }) => [styles.useLocationBtn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Use My Location"
              >
                {gpsLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={styles.useLocationBtnText}>📍 Use My Location</Text>
                )}
              </Pressable>
            </View>
            <TextInput
              style={[styles.input, errors.location != null && styles.inputError]}
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Snowdonia, Wales"
              placeholderTextColor={colors.outline}
              accessibilityLabel="Location"
            />
            {errors.location ? (
              <Text style={styles.errorText}>{errors.location}</Text>
            ) : null}
            {latitude != null && longitude != null ? (
              <Text style={styles.gpsHintText}>
                ✓ GPS Coordinates Saved: {latitude.toFixed(4)}, {longitude.toFixed(4)}
              </Text>
            ) : null}
          </View>

          <FormField
            label="Date (YYYY-MM-DD) *"
            value={date}
            onChangeText={setDate}
            placeholder="YYYY-MM-DD"
            error={errors.date}
          />

          <View style={styles.formGroup}>
            <Text style={styles.label}>Parking Available? *</Text>
            <View style={styles.radioRow}>
              <Pressable
                onPress={() => setParkingAvailable(true)}
                style={[
                  styles.radioButton,
                  parkingAvailable === true && styles.radioSelected,
                ]}
              >
                <Text
                  style={[
                    styles.radioText,
                    parkingAvailable === true && styles.radioTextSelected,
                  ]}
                >
                  Yes
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setParkingAvailable(false)}
                style={[
                  styles.radioButton,
                  parkingAvailable === false && styles.radioSelected,
                ]}
              >
                <Text
                  style={[
                    styles.radioText,
                    parkingAvailable === false && styles.radioTextSelected,
                  ]}
                >
                  No
                </Text>
              </Pressable>
            </View>
            {errors.parkingAvailable ? (
              <Text style={styles.errorText}>{errors.parkingAvailable}</Text>
            ) : null}
          </View>

          <FormField
            label="Length (km) *"
            value={lengthKm}
            onChangeText={setLengthKm}
            placeholder="e.g. 12.5"
            keyboardType="decimal-pad"
            error={errors.lengthKm}
          />

          <View style={styles.formGroup}>
            <Text style={styles.label}>Difficulty Level *</Text>
            <View style={styles.chipRow}>
              {DIFFICULTY_OPTIONS.map((opt: Difficulty) => (
                <Pressable
                  key={opt}
                  onPress={() => setDifficulty(opt)}
                  style={[
                    styles.chip,
                    difficulty === opt && styles.chipSelected,
                  ]}
                >
                  <DifficultyBadge difficulty={opt} />
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* OPTIONAL DESCRIPTION & EXTRAS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>General Details</Text>

          <FormField
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Add notes about terrain, equipment, or landmarks..."
            multiline
            numberOfLines={3}
            error={errors.description}
          />

          <Pressable
            onPress={() => setShowExtras(!showExtras)}
            style={styles.toggleRow}
          >
            <Text style={styles.toggleText}>
              {showExtras ? '▼ Hide Custom Fields' : '▶ Show Custom Fields'}
            </Text>
          </Pressable>

          {showExtras ? (
            <View style={styles.extrasSection}>
              <FormField
                label="Custom Field 1"
                value={customField1}
                onChangeText={setCustomField1}
                placeholder="e.g. Guide Name / Group Size"
              />
              <FormField
                label="Custom Field 2"
                value={customField2}
                onChangeText={setCustomField2}
                placeholder="e.g. Emergency Contact"
              />
            </View>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>GPS Location</Text>
          <View style={styles.rowBetween}>
            <Text style={styles.bodyText}>
              {latitude != null && longitude != null
                ? `Saved: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
                : 'No GPS coordinates saved.'}
            </Text>
            <Pressable
              onPress={handleCaptureGps}
              disabled={gpsLoading}
              style={({ pressed }) => [styles.smallButton, pressed && styles.pressed]}
            >
              {gpsLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text style={styles.smallButtonText}>Use My Location</Text>
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hike Photo</Text>
          <PhotoCapture
            photoUri={photoUri}
            onPhotoChange={setPhotoUri}
            onBusyChange={setUploading}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Duration & Pace</Text>
          <Text style={styles.hintText}>
            Estimated Duration (Naismith Rule):{' '}
            <Text style={styles.boldText}>
              {estimatedDurationMin > 0 ? formatMinutes(estimatedDurationMin) : '—'}
            </Text>
          </Text>

          <FormField
            label="Actual Duration (Minutes)"
            value={actualDurationMin}
            onChangeText={setActualDurationMin}
            placeholder="e.g. 150"
            keyboardType="number-pad"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weather Conditions</Text>
          <Text style={styles.label}>Condition</Text>
          <View style={styles.chipRow}>
            {WEATHER_CONDITION_OPTIONS.map((opt: WeatherCondition) => (
              <Pressable
                key={opt}
                onPress={() =>
                  setWeatherCondition(weatherCondition === opt ? undefined : opt)
                }
                style={[
                  styles.optionChip,
                  weatherCondition === opt && styles.optionChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.optionChipText,
                    weatherCondition === opt && styles.optionChipTextSelected,
                  ]}
                >
                  {opt}
                </Text>
              </Pressable>
            ))}
          </View>

          <FormField
            label="Weather Notes"
            value={weatherNotes}
            onChangeText={setWeatherNotes}
            placeholder="e.g. Sunny morning, light rain in afternoon"
            multiline
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trail Rating</Text>
          <View style={styles.ratingRow}>
            <StarRating
              value={trailRating}
              onChange={(r) => setTrailRating(r)}
              readonly={false}
            />
          </View>
          <FormField
            label="Trail Notes"
            value={trailNotes}
            onChangeText={setTrailNotes}
            placeholder="e.g. Muddy path near river, great condition overall"
            multiline
          />
        </View>

        {/* SUBMIT BUTTONS */}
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
                {uploading ? 'Syncing Photo...' : (isEditMode ? 'Update Hike' : 'Save Hike')}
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
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.headlineSmall, color: colors.onSurface },
  section: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.titleMedium,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  formGroup: { gap: spacing.xs },
  labelHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  useLocationBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: spacing.sm,
    backgroundColor: colors.primaryContainer,
  },
  useLocationBtnText: {
    ...typography.labelMedium,
    color: colors.onPrimaryContainer,
    fontWeight: '600',
  },
  label: { ...typography.labelLarge, color: colors.onSurface },
  input: {
    ...typography.bodyLarge,
    color: colors.onSurface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  inputError: {
    borderColor: colors.error,
  },
  errorText: { ...typography.bodySmall, color: colors.error },
  gpsHintText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  radioRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs },
  radioButton: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  radioSelected: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primary,
  },
  radioText: { ...typography.labelLarge, color: colors.onSurface },
  radioTextSelected: { color: colors.onPrimaryContainer, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { padding: spacing.xs, borderRadius: spacing.md },
  chipSelected: { borderWidth: 2, borderColor: colors.primary, borderRadius: spacing.md },
  optionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.surface,
  },
  optionChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionChipText: { ...typography.bodyMedium, color: colors.onSurface },
  optionChipTextSelected: { color: colors.onPrimary, fontWeight: '600' },
  toggleRow: { paddingVertical: spacing.xs },
  toggleText: { ...typography.labelLarge, color: colors.primary },
  extrasSection: { gap: spacing.md, paddingTop: spacing.xs },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  bodyText: { ...typography.bodyMedium, color: colors.onSurfaceVariant, flexShrink: 1 },
  smallButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: spacing.md,
    minHeight: 40,
    justifyContent: 'center',
  },
  smallButtonText: { ...typography.labelMedium, color: colors.primary },
  hintText: { ...typography.bodyMedium, color: colors.onSurfaceVariant },
  boldText: { fontWeight: '700', color: colors.primary },
  ratingRow: { marginVertical: spacing.xs },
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
