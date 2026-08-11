/**
 * Hike list — the authenticated root screen (plan §5 lines 683, 692-699).
 *
 * The root native stack (RootNavigator) supplies the header ("Hikes" title +
 * Logout action in headerRight), so this screen renders only content:
 * WeatherBanner, a live-search input, an action row (Filter -> Search
 * Filter screen, Delete All -> confirm dialog), and a FlatList of HikeCard
 * (-> HikeDetail). A floating "+" button navigates to AddHike (plan line
 * 685). Data comes from the zustand hikeStore, which loads all hikes for the
 * signed-in user and pushes any unsynced rows to Firebase.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { EmptyState } from '../components/EmptyState';
import { HikeCard } from '../components/HikeCard';
import { WeatherBanner } from '../components/WeatherBanner';
import type { RootStackParamList } from '../navigation/types';
import { getCurrentUser } from '../services/firebaseAuth';
import { useHikeStore } from '../store/hikeStore';
import { useObservationStore } from '../store/observationStore';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import type { Hike } from '../types';
import { getSampleHikes } from '../utils/seedHelper';

type Props = NativeStackScreenProps<RootStackParamList, 'HikeList'>;

export default function HikeListScreen({ navigation }: Props) {
  const hikes = useHikeStore((s) => s.hikes);
  const loading = useHikeStore((s) => s.loading);
  const error = useHikeStore((s) => s.error);
  const loadHikes = useHikeStore((s) => s.loadHikes);
  const deleteHike = useHikeStore((s) => s.deleteHike);
  const deleteAllHikes = useHikeStore((s) => s.deleteAllHikes);
  const addHike = useHikeStore((s) => s.addHike);
  const addObservation = useObservationStore((s) => s.addObservation);

  const [query, setQuery] = useState('');

  useEffect(() => {
    const userId = getCurrentUser()?.uid;
    if (userId) {
      loadHikes(userId);
    }
  }, [loadHikes]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return hikes;
    }
    return hikes.filter((h) => h.name.toLowerCase().includes(term));
  }, [hikes, query]);

  const confirmDelete = (hike: Hike) => {
    Alert.alert(
      'Delete hike?',
      `"${hike.name}" will be permanently removed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteHike(hike.id).catch((e) => {
              Alert.alert('Delete failed', e instanceof Error ? e.message : String(e));
            });
          },
        },
      ],
    );
  };

  const confirmDeleteAll = () => {
    Alert.alert(
      'Reset all database?',
      'All local and cloud hikes will be permanently removed. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset DB',
          style: 'destructive',
          onPress: () => {
            const userId = getCurrentUser()?.uid;
            deleteAllHikes(userId || '').catch((e) => {
              Alert.alert('Delete failed', e instanceof Error ? e.message : String(e));
            });
          },
        },
      ],
    );
  };

  const handleSeed = async () => {
    const userId = getCurrentUser()?.uid;
    if (!userId) return;

    try {
      Alert.alert('Seeding', 'Adding sample hikes and observations...');
      const samples = getSampleHikes();
      for (const sample of samples) {
        const hikeId = await addHike(sample.hike);
        for (const obs of sample.observations) {
          await addObservation({ ...obs, hikeId });
        }
      }
      Alert.alert('Success', 'Sample data added successfully!');
    } catch (e) {
      Alert.alert('Seed failed', e instanceof Error ? e.message : String(e));
    }
  };

  const renderHike = ({ item }: { item: Hike }) => (
    <HikeCard
      hike={item}
      onPress={() => navigation.navigate('HikeDetail', { hikeId: item.id })}
      onDelete={() => confirmDelete(item)}
    />
  );

  return (
    <View style={styles.screen}>
      <WeatherBanner />

      <View style={styles.toolbar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search hikes by name"
          placeholderTextColor={colors.onSurfaceVariant}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search hikes by name"
        />

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => navigation.navigate('SearchFilter')}
            style={({ pressed }) => [styles.outlinedButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Open search and filters"
          >
            <Text style={styles.outlinedButtonText}>Filter</Text>
          </Pressable>

          <Pressable
            onPress={handleSeed}
            style={({ pressed }) => [styles.outlinedButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Add sample data"
          >
            <Text style={styles.outlinedButtonText}>+ Samples</Text>
          </Pressable>

          <Pressable
            onPress={confirmDeleteAll}
            style={({ pressed }) => [
              styles.outlinedButton,
              styles.outlinedButtonDanger,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Reset database"
          >
            <Text style={[styles.outlinedButtonText, styles.outlinedButtonTextDanger]}>
              Reset DB
            </Text>
          </Pressable>
        </View>
      </View>

      {loading && hikes.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : null}

      {error != null && hikes.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderHike}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading && error == null ? (
            <EmptyState
              message={
                query.trim()
                  ? 'No hikes match your search.'
                  : undefined
              }
            />
          ) : null
        }
      />

      <Pressable
        onPress={() => navigation.navigate('AddHike', {})}
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        accessibilityRole="button"
        accessibilityLabel="Add hike"
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  toolbar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  searchInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    ...typography.bodyMedium,
    color: colors.onSurface,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  outlinedButton: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  outlinedButtonDanger: {
    borderColor: colors.error,
  },
  outlinedButtonText: {
    ...typography.labelLarge,
    color: colors.primary,
  },
  outlinedButtonTextDanger: {
    color: colors.error,
  },
  pressed: {
    opacity: 0.7,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  errorText: {
    ...typography.bodyMedium,
    color: colors.error,
    textAlign: 'center',
  },
  listContent: {
    flexGrow: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  fab: {
    position: 'absolute',
    right: spacing.xl,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabPressed: {
    backgroundColor: colors.inversePrimary,
  },
  fabText: {
    fontSize: 32,
    lineHeight: 38,
    color: colors.onPrimary,
    fontWeight: '500',
  },
});
