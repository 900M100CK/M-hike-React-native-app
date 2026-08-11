/**
 * Advanced Search & Filter Screen (plan §4 Feature D lines 347-351, §5 line 688).
 *
 * Provides multi-criteria filtering:
 * - Hike name & location (partial match)
 * - Date range (from / to YYYY-MM-DD)
 * - Length range (min / max km)
 * - Difficulty level
 *
 * Displays results live via SQLite filterHikes positional query execution.
 */
import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { DifficultyBadge } from '../components/DifficultyBadge';
import { EmptyState } from '../components/EmptyState';
import { FormField } from '../components/FormField';
import { HikeCard } from '../components/HikeCard';
import { getDatabase } from '../database/db';
import { filterHikes } from '../database/queries';
import type { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import type { Difficulty, Hike } from '../types';
import { DIFFICULTY_OPTIONS } from '../utils/constants';

type Props = NativeStackScreenProps<RootStackParamList, 'SearchFilter'>;

export default function SearchFilterScreen({ navigation }: Props) {
  // Filter Inputs
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minKm, setMinKm] = useState('');
  const [maxKm, setMaxKm] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | undefined>(undefined);

  // Results State
  const [results, setResults] = useState<Hike[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleApplyFilters = async () => {
    setLoading(true);
    setHasSearched(true);
    try {
      const db = await getDatabase();
      const rows = await filterHikes(db, {
        name: name.trim() || undefined,
        location: location.trim() || undefined,
        dateFrom: dateFrom.trim() || undefined,
        dateTo: dateTo.trim() || undefined,
        minKm: minKm.trim() ? parseFloat(minKm) : undefined,
        maxKm: maxKm.trim() ? parseFloat(maxKm) : undefined,
        difficulty: difficulty || undefined,
      });
      setResults(rows);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setName('');
    setLocation('');
    setDateFrom('');
    setDateTo('');
    setMinKm('');
    setMaxKm('');
    setDifficulty(undefined);
    setResults(null);
    setHasSearched(false);
  };

  const renderHikeItem = ({ item }: { item: Hike }) => (
    <HikeCard
      hike={item}
      onPress={() => navigation.navigate('HikeDetail', { hikeId: item.id })}
    />
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.headerTitle}>Advanced Search & Filter</Text>

        <View style={styles.filterCard}>
          <FormField
            label="Hike Name"
            value={name}
            onChangeText={setName}
            placeholder="Partial name match..."
          />

          <FormField
            label="Location"
            value={location}
            onChangeText={setLocation}
            placeholder="Partial location match..."
          />

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <FormField
                label="Date From"
                value={dateFrom}
                onChangeText={setDateFrom}
                placeholder="YYYY-MM-DD"
              />
            </View>
            <View style={styles.halfWidth}>
              <FormField
                label="Date To"
                value={dateTo}
                onChangeText={setDateTo}
                placeholder="YYYY-MM-DD"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <FormField
                label="Min Distance (km)"
                value={minKm}
                onChangeText={setMinKm}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.halfWidth}>
              <FormField
                label="Max Distance (km)"
                value={maxKm}
                onChangeText={setMaxKm}
                placeholder="500"
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Difficulty</Text>
            <View style={styles.chipRow}>
              {DIFFICULTY_OPTIONS.map((opt: Difficulty) => (
                <Pressable
                  key={opt}
                  onPress={() =>
                    setDifficulty(difficulty === opt ? undefined : opt)
                  }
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

          <View style={styles.actionRow}>
            <Pressable
              onPress={handleApplyFilters}
              disabled={loading}
              style={({ pressed }) => [
                styles.applyButton,
                (pressed || loading) && styles.pressed,
              ]}
            >
              {loading ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleReset}
              style={({ pressed }) => [
                styles.resetButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </Pressable>
          </View>
        </View>

        {hasSearched ? (
          <View style={styles.resultsSection}>
            <Text style={styles.resultsTitle}>
              Filter Results ({results?.length ?? 0})
            </Text>

            {loading ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : (
              <FlatList
                data={results ?? []}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderHikeItem}
                scrollEnabled={false}
                contentContainerStyle={styles.listContent}
                ListEmptyComponent={
                  <EmptyState message="No hikes match the selected filter criteria." />
                }
              />
            )}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  headerTitle: { ...typography.headlineSmall, color: colors.onSurface },
  filterCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    borderRadius: spacing.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  row: { flexDirection: 'row', gap: spacing.md },
  halfWidth: { flex: 1 },
  formGroup: { gap: spacing.xs },
  label: { ...typography.labelLarge, color: colors.onSurface },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { padding: spacing.xs, borderRadius: spacing.md },
  chipSelected: { borderWidth: 2, borderColor: colors.primary, borderRadius: spacing.md },
  actionRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm },
  applyButton: {
    flex: 2,
    minHeight: 48,
    borderRadius: spacing.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: { ...typography.titleMedium, color: colors.onPrimary },
  resetButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: spacing.xl,
    borderWidth: 1,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: { ...typography.labelLarge, color: colors.onSurface },
  resultsSection: { gap: spacing.md, marginTop: spacing.md },
  resultsTitle: { ...typography.titleMedium, color: colors.primary },
  listContent: { gap: spacing.md },
  pressed: { opacity: 0.7 },
});
