/**
 * Firebase Realtime Database Sync service for M-Hike RN.
 * Uses Firebase JS SDK with configured databaseURL.
 */
import { ref, set, remove, get } from 'firebase/database';
import { database } from './firebaseConfig';
import type { Hike, Observation } from '../types';

const cleanPayload = <T>(obj: T): any => JSON.parse(JSON.stringify(obj));

/** Best-effort upload of a hike to users/{uid}/hikes/{hikeId}. */
export const pushHike = async (uid: string, hike: Hike): Promise<void> => {
  try {
    const hikeRef = ref(database, `users/${uid}/hikes/${hike.id}`);
    await set(hikeRef, cleanPayload(hike));
  } catch (error) {
    console.warn('[Firebase Sync] Push hike failed:', error);
  }
};

/** Best-effort removal of a single hike from the cloud. */
export const removeHike = async (uid: string, hikeId: number): Promise<void> => {
  try {
    const hikeRef = ref(database, `users/${uid}/hikes/${hikeId}`);
    await remove(hikeRef);
  } catch (error) {
    console.warn('[Firebase Sync] Remove hike failed:', error);
  }
};

/** Best-effort removal of every cloud hike for a user. */
export const removeAllHikes = async (uid: string): Promise<void> => {
  try {
    const userHikesRef = ref(database, `users/${uid}/hikes`);
    await remove(userHikesRef);
  } catch (error) {
    console.warn('[Firebase Sync] Remove all hikes failed:', error);
  }
};

/** Fetch all hikes for a user from Firebase Realtime Database. */
export const fetchHikes = async (uid: string): Promise<Hike[]> => {
  try {
    const userHikesRef = ref(database, `users/${uid}/hikes`);
    const snapshot = await get(userHikesRef);
    if (snapshot.exists()) {
      const data = snapshot.val();
      if (!data) return [];
      if (Array.isArray(data)) {
        return data.filter(Boolean) as Hike[];
      }
      return Object.values(data).filter(Boolean) as Hike[];
    }
  } catch (error) {
    console.warn('[Firebase Sync] Fetch hikes failed:', error);
  }
  return [];
};

/** Best-effort upload of an observation to users/{uid}/hikes/{hikeId}/observations/{obsId}. */
export const pushObservation = async (
  uid: string,
  hikeId: number,
  obs: Observation
): Promise<void> => {
  try {
    const obsRef = ref(database, `users/${uid}/hikes/${hikeId}/observations/${obs.id}`);
    await set(obsRef, cleanPayload(obs));
  } catch (error) {
    console.warn('[Firebase Sync] Push observation failed:', error);
  }
};

/** Best-effort removal of a single observation from the cloud. */
export const removeObservation = async (
  uid: string,
  hikeId: number,
  obsId: number
): Promise<void> => {
  try {
    const obsRef = ref(database, `users/${uid}/hikes/${hikeId}/observations/${obsId}`);
    await remove(obsRef);
  } catch (error) {
    console.warn('[Firebase Sync] Remove observation failed:', error);
  }
};

/** Fetch all observations for a hike from Firebase Realtime Database. */
export const fetchObservations = async (
  uid: string,
  hikeId: number
): Promise<Observation[]> => {
  try {
    const obsRef = ref(database, `users/${uid}/hikes/${hikeId}/observations`);
    const snapshot = await get(obsRef);
    if (snapshot.exists()) {
      const data = snapshot.val();
      if (!data) return [];
      if (Array.isArray(data)) {
        return data.filter(Boolean) as Observation[];
      }
      return Object.values(data).filter(Boolean) as Observation[];
    }
  } catch (error) {
    console.warn('[Firebase Sync] Fetch observations failed:', error);
  }
  return [];
};

/** Publish a hike with its observations to the public online feed. */
export const publishPublicHike = async (
  uid: string,
  email: string,
  hike: Hike,
  observations: Observation[]
): Promise<void> => {
  try {
    const publicRef = ref(database, `public_hikes/${uid}_${hike.id}`);
    const payload = cleanPayload({
      ...hike,
      authorUid: uid,
      authorEmail: email,
      publishedAt: new Date().toISOString(),
      observations: observations,
    });
    await set(publicRef, payload);
  } catch (error) {
    console.warn('[Firebase Sync] Publish public hike failed:', error);
    throw error;
  }
};

/** Remove a published hike from the public online feed. */
export const removePublicHike = async (uid: string, hikeId: number): Promise<void> => {
  try {
    const publicRef = ref(database, `public_hikes/${uid}_${hikeId}`);
    await remove(publicRef);
  } catch (error) {
    console.warn('[Firebase Sync] Remove public hike failed:', error);
    throw error;
  }
};

/** Fetch all public online hikes from the feed. */
export const fetchPublicHikes = async (): Promise<any[]> => {
  try {
    const publicHikesRef = ref(database, 'public_hikes');
    const snapshot = await get(publicHikesRef);
    if (snapshot.exists()) {
      const data = snapshot.val();
      if (!data) return [];
      
      const hikes = Object.values(data).filter(Boolean) as any[];
      return hikes.map(hike => {
        if (hike && hike.observations && !Array.isArray(hike.observations)) {
          hike.observations = Object.values(hike.observations).filter(Boolean);
        }
        return hike;
      });
    }
  } catch (error) {
    console.warn('[Firebase Sync] Fetch public hikes failed:', error);
  }
  return [];
};

