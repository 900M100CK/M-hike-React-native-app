import { create } from 'zustand';

import { getDatabase } from '../database/db';
import {
  deleteAllHikesByUser,
  deleteAllHikesLocal,
  deleteHikeById,
  getAllHikesByUser,
  getObservationsForHike,
  insertHike,
  insertObservation,
  markHikeSynced,
  updateHike as updateHikeRow,
} from '../database/queries';
import { getCurrentUser } from '../services/firebaseAuth';
import { fetchHikes, pushHike, removeAllHikes, removeHike } from '../services/firebaseSync';
import type { Hike, HikeInput } from '../types';

interface HikeStore {
  hikes: Hike[];
  loading: boolean;
  error: string | null;
  loadHikes: (userId: string) => Promise<void>;
  addHike: (hike: Omit<Hike, 'id'>) => Promise<number>;
  updateHike: (hike: Hike) => Promise<void>;
  deleteHike: (id: number) => Promise<void>;
  deleteAllHikes: (userId: string) => Promise<void>;
}

const normalizeParkingAvailable = (value: any): boolean => {
  if (value === null || value === undefined) return false;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  return false;
};

export const useHikeStore = create<HikeStore>((set, get) => ({
  hikes: [],
  loading: false,
  error: null,

  loadHikes: async (userId) => {
    set({ loading: true, error: null });
    try {
      const db = await getDatabase();
      const targetUid = userId || 'DUppRGsCkrRDM6TdeLFUkSa2ROq1';
      let hikes = await getAllHikesByUser(db, targetUid);

      // Attempt to pull hikes from Firebase Realtime Database
      try {
        const cloudHikes = await fetchHikes(targetUid);
        if (cloudHikes && cloudHikes.length > 0) {
          for (const cHike of cloudHikes) {
            if (!cHike || typeof cHike !== 'object' || !cHike.name) continue;
            const existing = hikes.find((h) => h.id === cHike.id || h.name === cHike.name);
            let targetHikeId = existing?.id;
            if (!existing) {
              const toInsert: HikeInput = {
                name: cHike.name,
                location: cHike.location ?? '',
                date: cHike.date ?? '',
                parkingAvailable: normalizeParkingAvailable(cHike.parkingAvailable),
                lengthKm: cHike.lengthKm ?? 0,
                difficulty: cHike.difficulty ?? 'Easy',
                description: cHike.description,
                customField1: cHike.customField1,
                customField2: cHike.customField2,
                userId: targetUid,
                isSynced: true,
                latitude: cHike.latitude,
                longitude: cHike.longitude,
                photoUri: cHike.photoUri,
                estimatedDurationMin: cHike.estimatedDurationMin ?? 0,
                actualDurationMin: cHike.actualDurationMin ?? 0,
                weatherCondition: cHike.weatherCondition,
                weatherNotes: cHike.weatherNotes,
                trailRating: cHike.trailRating,
                trailNotes: cHike.trailNotes,
              };
              targetHikeId = await insertHike(db, toInsert);
            } else if (!existing.isSynced) {
              await markHikeSynced(db, existing.id);
            }

            // Sync nested observations if present in Firebase hike payload
            const rawObs = (cHike as any).observations;
            const validHikeId = typeof targetHikeId === 'number' && targetHikeId > 0;

            if (validHikeId && rawObs && typeof rawObs === 'object') {
              const obsList = Array.isArray(rawObs)
                ? rawObs.filter(Boolean)
                : Object.values(rawObs).filter(Boolean);
              
              const localObs = await getObservationsForHike(db, targetHikeId as number);
              for (const cObs of obsList as any[]) {
                if (!cObs || typeof cObs !== 'object' || !cObs.title) continue;
                const obsExisting = localObs.find(
                  (o) => o.id === cObs.id || (o.title === cObs.title && o.obsTime === cObs.obsTime),
                );
                if (!obsExisting) {
                  try {
                    await insertObservation(db, {
                      hikeId: targetHikeId as number,
                      title: String(cObs.title),
                      obsTime: String(cObs.obsTime ?? '00:00'),
                      comment: cObs.comment != null ? String(cObs.comment) : undefined,
                      stepCount: typeof cObs.stepCount === 'number' ? cObs.stepCount : undefined,
                      photoUri: cObs.photoUri != null ? String(cObs.photoUri) : undefined,
                      temperatureCelsius: typeof cObs.temperatureCelsius === 'number' ? cObs.temperatureCelsius : undefined,
                      isSynced: true,
                    });
                  } catch (obsErr) {
                    console.warn('[HikeStore] Insert observation failed, skipping:', obsErr);
                  }
                }
              }
            }
          }
          // Refresh list from local DB after cloud sync
          hikes = await getAllHikesByUser(db, targetUid);
        }
      } catch (cloudErr) {
        console.warn('[HikeStore] Firebase sync pull note:', cloudErr);
      }

      // Push any unsynced local hikes to cloud
      const unsynced = hikes.filter((h) => !h.isSynced);
      unsynced.forEach((h) =>
        pushHike(targetUid, h)
          .then(() => markHikeSynced(db, h.id))
          .catch(() => {}),
      );

      set({ hikes, loading: false });
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : String(e),
        loading: false,
      });
    }
  },

  addHike: async (hike: HikeInput) => {
    const db = await getDatabase();
    const userId = getCurrentUser()?.uid;
    const saved = { 
      ...hike, 
      userId, 
      isSynced: false,
      parkingAvailable: normalizeParkingAvailable(hike.parkingAvailable),
    };
    const id = await insertHike(db, saved);
    const withId = { ...saved, id };
    if (userId) {
      pushHike(userId, withId)
        .then(() => markHikeSynced(db, id))
        .catch(() => {});
    }
    set((s) => ({ hikes: [withId, ...s.hikes] }));
    return id;
  },

  updateHike: async (hike) => {
    const db = await getDatabase();
    const normalized = {
      ...hike,
      parkingAvailable: normalizeParkingAvailable(hike.parkingAvailable),
    };
    await updateHikeRow(db, normalized);
    const synced = { ...normalized, isSynced: true };
    if (hike.userId) {
      pushHike(hike.userId, synced)
        .then(() => markHikeSynced(db, hike.id))
        .catch(() => {});
    }
    set((s) => ({
      hikes: s.hikes.map((h) => (h.id === hike.id ? synced : h)),
    }));
  },

  deleteHike: async (id) => {
    const db = await getDatabase();
    const hike = get().hikes.find((h) => h.id === id);
    const userId = hike?.userId ?? getCurrentUser()?.uid ?? null;
    await deleteHikeById(db, id);
    if (userId) {
      removeHike(userId, id).catch(() => {});
    }
    set((s) => ({ hikes: s.hikes.filter((h) => h.id !== id) }));
  },

  deleteAllHikes: async (userId) => {
    const db = await getDatabase();
    await deleteAllHikesLocal(db); // Clear everything locally for a full reset
    if (userId) {
      removeAllHikes(userId).catch(() => {});
    }
    set({ hikes: [] });
  },
}));