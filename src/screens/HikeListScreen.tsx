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
import { getDatabase } from '../database/db';
import { getObservationsForHike } from '../database/queries';
import { getCurrentUser } from '../services/firebaseAuth';
import { publishPublicHike, fetchPublicHikes, removePublicHike } from '../services/firebaseSync';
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

  const [activeTab, setActiveTab] = useState<'my-hikes' | 'online-hikes'>('my-hikes');
  const [publicHikes, setPublicHikes] = useState<any[]>([]);
  const [publicLoading, setPublicLoading] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const userId = getCurrentUser()?.uid;
    if (userId) {
      loadHikes(userId);
    }
  }, [loadHikes]);

  const loadPublicFeed = async () => {
    setPublicLoading(true);
    try {
      const feed = await fetchPublicHikes();
      setPublicHikes(feed);
    } catch (err) {
      console.warn(err);
    } finally {
      setPublicLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'online-hikes') {
      loadPublicFeed();
    }
  }, [activeTab]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (activeTab === 'my-hikes') {
      if (!term) return hikes;
      return hikes.filter((h) => h.name.toLowerCase().includes(term));
    } else {
      if (!term) return publicHikes;
      return publicHikes.filter((h) => h.name.toLowerCase().includes(term));
    }
  }, [hikes, publicHikes, activeTab, query]);

  const handlePublish = async (hike: Hike) => {
    const user = getCurrentUser();
    if (!user) {
      Alert.alert('Authentication Required', 'You must be signed in to publish hikes.');
      return;
    }
    Alert.alert(
      'Publish to Online Feed?',
      `Do you want to share "${hike.name}" and its observations with the public?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Publish',
          onPress: async () => {
            try {
              const db = await getDatabase();
              const obsList = await getObservationsForHike(db, hike.id);
              await publishPublicHike(user.uid, user.email || 'anonymous', hike, obsList);
              Alert.alert('Success', 'Hike has been published to the online feed!');
            } catch (e: any) {
              Alert.alert('Publish Failed', e.message || String(e));
            }
          },
        },
      ]
    );
  };

  const handleUnpublish = async (hikeId: number) => {
    const user = getCurrentUser();
    if (!user) return;
    Alert.alert(
      'Remove from Feed?',
      'This hike will be removed from the online public list.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removePublicHike(user.uid, hikeId);
              loadPublicFeed();
              Alert.alert('Success', 'Hike removed from online feed.');
            } catch (e: any) {
              Alert.alert('Error', e.message || String(e));
            }
          },
        },
      ]
    );
  };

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

  const renderHike = ({ item }: { item: any }) => {
    if (activeTab === 'my-hikes') {
      return (
        <HikeCard
          hike={item}
          onPress={() => navigation.navigate('HikeDetail', { hikeId: item.id, isOnline: false })}
          onDelete={() => confirmDelete(item)}
          onPublish={() => handlePublish(item)}
        />
      );
    } else {
      const currentUser = getCurrentUser();
      const isOwner = currentUser && item.authorUid === currentUser.uid;
      return (
        <HikeCard
          hike={item}
          onPress={() => navigation.navigate('HikeDetail', { hikeId: item.id, isOnline: true, publicHike: item })}
          authorEmail={item.authorEmail}
          onDelete={isOwner ? () => handleUnpublish(item.id) : undefined}
        />
      );
    }
  };

  const isListLoading = activeTab === 'my-hikes' ? (loading && hikes.length === 0) : publicLoading;

  return (
    <View style={styles.screen}>
      <WeatherBanner />

      <View style={styles.tabsContainer}>
        <Pressable
          onPress={() => setActiveTab('my-hikes')}
          style={[styles.tabButton, activeTab === 'my-hikes' && styles.activeTabButton]}
        >
          <Text style={[styles.tabButtonText, activeTab === 'my-hikes' && styles.activeTabButtonText]}>
            My Hikes
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('online-hikes')}
          style={[styles.tabButton, activeTab === 'online-hikes' && styles.activeTabButton]}
        >
          <Text style={[styles.tabButtonText, activeTab === 'online-hikes' && styles.activeTabButtonText]}>
            Online Feed
          </Text>
        </Pressable>
      </View>

      <View style={styles.toolbar}>
        <TextInput
          style={styles.searchInput}
          placeholder={activeTab === 'my-hikes' ? "Search hikes by name" : "Search public hikes"}
          placeholderTextColor={colors.onSurfaceVariant}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="while-editing"
          accessibilityLabel="Search hikes by name"
        />

        {activeTab === 'my-hikes' && (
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
        )}
      </View>

      {isListLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : null}

      {error != null && activeTab === 'my-hikes' && hikes.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => (activeTab === 'my-hikes' ? item.id.toString() : `${item.authorUid}_${item.id}`)}
        renderItem={renderHike}
        contentContainerStyle={styles.listContent}
        refreshing={activeTab === 'online-hikes' && publicLoading}
        onRefresh={activeTab === 'online-hikes' ? loadPublicFeed : undefined}
        ListEmptyComponent={
          !isListLoading && (activeTab === 'my-hikes' ? error == null : true) ? (
            <EmptyState
              message={
                query.trim()
                  ? 'No hikes match your search.'
                  : activeTab === 'online-hikes'
                  ? 'No online hikes published yet.'
                  : undefined
              }
            />
          ) : null
        }
      />

      {activeTab === 'my-hikes' && (
        <Pressable
          onPress={() => navigation.navigate('AddHike', {})}
          style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
          accessibilityRole="button"
          accessibilityLabel="Add hike"
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      )}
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
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceVariant,
    padding: spacing.xs,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: spacing.md,
  },
  tabButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: spacing.sm,
  },
  activeTabButton: {
    backgroundColor: colors.surface,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tabButtonText: {
    ...typography.labelLarge,
    color: colors.onSurfaceVariant,
  },
  activeTabButtonText: {
    color: colors.primary,
    fontWeight: '700',
  },
});
