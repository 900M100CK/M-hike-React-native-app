import { create } from 'zustand';

import { getDatabase } from '../database/db';
import {
  deleteObservationById,
  getObservationsForHike,
  insertObservation,
  markObservationSynced,
  updateObservation as updateObservationRow,
} from '../database/queries';
import { getCurrentUser } from '../services/firebaseAuth';
import {
  fetchObservations,
  pushObservation,
  removeObservation,
} from '../services/firebaseSync';
import type { Observation, ObservationInput, ObservationUpdate } from '../types';

interface ObservationStore {
  observations: Observation[];
  loading: boolean;
  error: string | null;
  loadObservations: (hikeId: number) => Promise<void>;
  addObservation: (obs: ObservationInput) => Promise<number>;
  updateObservation: (id: number, obs: ObservationUpdate) => Promise<void>;
  deleteObservation: (id: number) => Promise<void>;
  clearObservations: () => void;
}

export const useObservationStore = create<ObservationStore>((set, get) => ({
  observations: [],
  loading: false,
  error: null,

  loadObservations: async (hikeId) => {
    set({ loading: true, error: null });
    try {
      const db = await getDatabase();
      const user = getCurrentUser();
      const targetUid = user?.uid || 'DUppRGsCkrRDM6TdeLFUkSa2ROq1';
      let observations = await getObservationsForHike(db, hikeId);

      // Attempt cloud pull for observations
      if (targetUid) {
        try {
          const cloudObs = await fetchObservations(targetUid, hikeId);
          if (cloudObs && cloudObs.length > 0) {
            for (const cObs of cloudObs) {
              if (!cObs || typeof cObs !== 'object' || !cObs.title) continue;

              // Find local by cloud ID or (title + time)
              const existing = observations.find(
                (o) => o.id === cObs.id || (o.title === cObs.title && o.obsTime === cObs.obsTime)
              );

              if (!existing) {
                const toInsert: ObservationInput = {
                  hikeId,
                  title: cObs.title,
                  obsTime: cObs.obsTime,
                  comment: cObs.comment,
                  stepCount: cObs.stepCount,
                  photoUri: cObs.photoUri,
                  temperatureCelsius: cObs.temperatureCelsius,
                  isSynced: true,
                };
                await insertObservation(db, toInsert);
              } else if (!existing.isSynced) {
                await markObservationSynced(db, existing.id);
              }
            }
            observations = await getObservationsForHike(db, hikeId);
          }
        } catch (cloudErr) {
          console.warn('[ObservationStore] Cloud pull note:', cloudErr);
        }
      }

      // Sync any local unsynced observations to cloud
      if (targetUid) {
        const unsynced = observations.filter((o) => !o.isSynced);
        unsynced.forEach((o) =>
          pushObservation(targetUid, hikeId, o)
            .then(() => markObservationSynced(db, o.id))
            .catch(() => {}),
        );
      }

      set({ observations, loading: false });
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : String(e),
        loading: false,
      });
    }
  },

  addObservation: async (obs) => {
    const db = await getDatabase();
    const userId = getCurrentUser()?.uid;
    const saved = { ...obs, isSynced: false };
    const id = await insertObservation(db, saved);
    const withId: Observation = { ...saved, id };
    if (userId) {
      pushObservation(userId, obs.hikeId, withId)
        .then(() => markObservationSynced(db, id))
        .catch(() => {});
    }
    set((s) => ({ observations: [withId, ...s.observations] }));
    return id;
  },

  updateObservation: async (id, obs) => {
    const db = await getDatabase();
    const userId = getCurrentUser()?.uid;
    await updateObservationRow(db, id, obs);
    const current = get().observations.find((o) => o.id === id);
    if (current) {
      const updated: Observation = { ...current, ...obs, isSynced: true };
      if (userId) {
        pushObservation(userId, current.hikeId, updated)
          .then(() => markObservationSynced(db, id))
          .catch(() => {});
      }
      set((s) => ({
        observations: s.observations.map((o) => (o.id === id ? updated : o)),
      }));
    }
  },

  deleteObservation: async (id) => {
    const db = await getDatabase();
    const userId = getCurrentUser()?.uid;
    const current = get().observations.find((o) => o.id === id);
    await deleteObservationById(db, id);
    if (userId && current) {
      removeObservation(userId, current.hikeId, id).catch(() => {});
    }
    set((s) => ({
      observations: s.observations.filter((o) => o.id !== id),
    }));
  },

  clearObservations: () => {
    set({ observations: [], loading: false, error: null });
  },
}));
