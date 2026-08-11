/**
 * SQL-only data access layer. Every exported function takes the
 * database handle as its first argument (see db.ts / plan §3).
 *
 * All statements use positional `?` parameter binding — user input is
 * never interpolated into SQL. Row mappers convert snake_case rows to
 * the camelCase domain types in types/.
 */
import * as SQLite from 'expo-sqlite';

import type {
  Difficulty,
  FilterParams,
  Hike,
  HikeInput,
  HikeUpdate,
  Observation,
  ObservationInput,
  ObservationUpdate,
  WeatherCondition,
} from '../types';

// ---------------------------------------------------------------------------
// Row mappers (snake_case -> camelCase)
// ---------------------------------------------------------------------------

interface HikeRow {
  id: number;
  name: string;
  location: string;
  date: string;
  parking_available: number;
  length_km: number | null;
  difficulty: Difficulty;
  description: string | null;
  custom_field_1: string | null;
  custom_field_2: string | null;
  user_id: string | null;
  is_synced: number;
  latitude: number | null;
  longitude: number | null;
  photo_uri: string | null;
  estimated_duration_min: number;
  actual_duration_min: number;
  weather_condition: string | null;
  weather_notes: string | null;
  trail_rating: number | null;
  trail_notes: string | null;
}

interface ObservationRow {
  id: number;
  hike_id: number;
  title: string;
  obs_time: string;
  comment: string | null;
  step_count: number | null;
  photo_uri: string | null;
  temperature_celsius: number | null;
  is_synced: number;
}

function toHike(row: HikeRow): Hike {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    date: row.date,
    parkingAvailable: row.parking_available === 1,
    lengthKm: row.length_km ?? 0,
    difficulty: row.difficulty,
    description: row.description ?? undefined,
    customField1: row.custom_field_1 ?? undefined,
    customField2: row.custom_field_2 ?? undefined,
    userId: row.user_id ?? undefined,
    isSynced: row.is_synced === 1,
    latitude: row.latitude ?? undefined,
    longitude: row.longitude ?? undefined,
    photoUri: row.photo_uri ?? undefined,
    estimatedDurationMin: row.estimated_duration_min,
    actualDurationMin: row.actual_duration_min,
    weatherCondition:
      (row.weather_condition as WeatherCondition | null) ?? undefined,
    weatherNotes: row.weather_notes ?? undefined,
    trailRating: row.trail_rating ?? undefined,
    trailNotes: row.trail_notes ?? undefined,
  };
}

function toObservation(row: ObservationRow): Observation {
  return {
    id: row.id,
    hikeId: row.hike_id,
    title: row.title,
    obsTime: row.obs_time,
    comment: row.comment ?? undefined,
    stepCount: row.step_count ?? undefined,
    photoUri: row.photo_uri ?? undefined,
    temperatureCelsius: row.temperature_celsius ?? undefined,
    isSynced: row.is_synced === 1,
  };
}

// ---------------------------------------------------------------------------
// Insert
// ---------------------------------------------------------------------------

/** Insert a new hike. Returns the auto-generated id. */
export const insertHike = async (
  db: SQLite.SQLiteDatabase,
  hike: HikeInput,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO hikes (
       name, location, date, parking_available, length_km, difficulty,
       description, custom_field_1, custom_field_2, user_id, is_synced,
       latitude, longitude, photo_uri, estimated_duration_min,
       actual_duration_min, weather_condition, weather_notes, trail_rating,
       trail_notes
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    hike.name,
    hike.location,
    hike.date,
    hike.parkingAvailable ? 1 : 0,
    hike.lengthKm,
    hike.difficulty,
    hike.description ?? null,
    hike.customField1 ?? null,
    hike.customField2 ?? null,
    hike.userId ?? null,
    hike.isSynced ? 1 : 0,
    hike.latitude ?? null,
    hike.longitude ?? null,
    hike.photoUri ?? null,
    hike.estimatedDurationMin,
    hike.actualDurationMin,
    hike.weatherCondition ?? null,
    hike.weatherNotes ?? null,
    hike.trailRating ?? null,
    hike.trailNotes ?? null,
  );
  return result.lastInsertRowId;
};

/** Insert a new observation. Returns the auto-generated id. */
export const insertObservation = async (
  db: SQLite.SQLiteDatabase,
  obs: ObservationInput,
): Promise<number> => {
  const result = await db.runAsync(
    `INSERT INTO observations (
       hike_id, title, obs_time, comment, step_count, photo_uri,
       temperature_celsius, is_synced
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    obs.hikeId,
    obs.title,
    obs.obsTime,
    obs.comment ?? null,
    obs.stepCount ?? null,
    obs.photoUri ?? null,
    obs.temperatureCelsius ?? null,
    obs.isSynced ? 1 : 0,
  );
  return result.lastInsertRowId;
};

// ---------------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------------

/** Update all mutable fields of a hike (full update). */
export const updateHike = async (
  db: SQLite.SQLiteDatabase,
  hike: Hike,
): Promise<void> => {
  await db.runAsync(
    `UPDATE hikes SET
       name = ?, location = ?, date = ?, parking_available = ?, length_km = ?,
       difficulty = ?, description = ?, custom_field_1 = ?, custom_field_2 = ?,
       user_id = ?, is_synced = ?, latitude = ?, longitude = ?, photo_uri = ?,
       estimated_duration_min = ?, actual_duration_min = ?,
       weather_condition = ?, weather_notes = ?, trail_rating = ?,
       trail_notes = ?
     WHERE id = ?`,
    hike.name,
    hike.location,
    hike.date,
    hike.parkingAvailable ? 1 : 0,
    hike.lengthKm,
    hike.difficulty,
    hike.description ?? null,
    hike.customField1 ?? null,
    hike.customField2 ?? null,
    hike.userId ?? null,
    hike.isSynced ? 1 : 0,
    hike.latitude ?? null,
    hike.longitude ?? null,
    hike.photoUri ?? null,
    hike.estimatedDurationMin,
    hike.actualDurationMin,
    hike.weatherCondition ?? null,
    hike.weatherNotes ?? null,
    hike.trailRating ?? null,
    hike.trailNotes ?? null,
    hike.id,
  );
};

/** Update any subset of an observation's editable fields. */
export const updateObservation = async (
  db: SQLite.SQLiteDatabase,
  id: number,
  obs: ObservationUpdate,
): Promise<void> => {
  const setClauses: string[] = [];
  const values: SQLite.SQLiteBindValue[] = [];

  if (obs.title !== undefined) {
    setClauses.push('title = ?');
    values.push(obs.title);
  }
  if (obs.obsTime !== undefined) {
    setClauses.push('obs_time = ?');
    values.push(obs.obsTime);
  }
  if (obs.comment !== undefined) {
    setClauses.push('comment = ?');
    values.push(obs.comment ?? null);
  }
  if (obs.stepCount !== undefined) {
    setClauses.push('step_count = ?');
    values.push(obs.stepCount ?? null);
  }
  if (obs.photoUri !== undefined) {
    setClauses.push('photo_uri = ?');
    values.push(obs.photoUri ?? null);
  }
  if (obs.temperatureCelsius !== undefined) {
    setClauses.push('temperature_celsius = ?');
    values.push(obs.temperatureCelsius ?? null);
  }
  if (obs.isSynced !== undefined) {
    setClauses.push('is_synced = ?');
    values.push(obs.isSynced ? 1 : 0);
  }

  if (setClauses.length === 0) {
    return;
  }

  values.push(id);
  await db.runAsync(
    `UPDATE observations SET ${setClauses.join(', ')} WHERE id = ?`,
    values,
  );
};

/** Flag an observation as successfully synced to Firebase. */
export const markObservationSynced = async (
  db: SQLite.SQLiteDatabase,
  id: number,
): Promise<void> => {
  await db.runAsync('UPDATE observations SET is_synced = 1 WHERE id = ?', id);
};

/** Flag a hike as successfully synced to Firebase. */
export const markHikeSynced = async (
  db: SQLite.SQLiteDatabase,
  id: number,
): Promise<void> => {
  await db.runAsync('UPDATE hikes SET is_synced = 1 WHERE id = ?', id);
};

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

/** Delete a hike (cascades to its observations via FK). */
export const deleteHikeById = async (
  db: SQLite.SQLiteDatabase,
  id: number,
): Promise<void> => {
  await db.runAsync('DELETE FROM hikes WHERE id = ?', id);
};

/** Delete every hike belonging to a user (Firebase sign-out cleanup). */
export const deleteAllHikesByUser = async (
  db: SQLite.SQLiteDatabase,
  uid: string,
): Promise<void> => {
  await db.runAsync('DELETE FROM hikes WHERE user_id = ?', uid);
};

/** Delete every hike in the database (Full Reset). */
export const deleteAllHikesLocal = async (
  db: SQLite.SQLiteDatabase,
): Promise<void> => {
  await db.runAsync('DELETE FROM hikes');
};

/** Delete a single observation. */
export const deleteObservationById = async (
  db: SQLite.SQLiteDatabase,
  id: number,
): Promise<void> => {
  await db.runAsync('DELETE FROM observations WHERE id = ?', id);
};

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

/** All hikes for a user, newest first. */
export const getAllHikesByUser = async (
  db: SQLite.SQLiteDatabase,
  uid: string,
): Promise<Hike[]> => {
  const rows = await db.getAllAsync<HikeRow>(
    'SELECT * FROM hikes WHERE user_id = ? ORDER BY date DESC',
    uid,
  );
  return rows.map(toHike);
};

/** A single hike by id, or null. */
export const getHikeById = async (
  db: SQLite.SQLiteDatabase,
  id: number,
): Promise<Hike | null> => {
  const row = await db.getFirstAsync<HikeRow>(
    'SELECT * FROM hikes WHERE id = ?',
    id,
  );
  return row ? toHike(row) : null;
};

/** Hikes still awaiting Firebase sync (is_synced = 0). */
export const getUnsyncedHikesByUser = async (
  db: SQLite.SQLiteDatabase,
  uid: string,
): Promise<Hike[]> => {
  const rows = await db.getAllAsync<HikeRow>(
    'SELECT * FROM hikes WHERE user_id = ? AND is_synced = 0 ORDER BY date DESC',
    uid,
  );
  return rows.map(toHike);
};

/** All observations for a hike, newest first. */
export const getObservationsForHike = async (
  db: SQLite.SQLiteDatabase,
  hikeId: number,
): Promise<Observation[]> => {
  const rows = await db.getAllAsync<ObservationRow>(
    'SELECT * FROM observations WHERE hike_id = ? ORDER BY obs_time DESC',
    hikeId,
  );
  return rows.map(toObservation);
};

// ---------------------------------------------------------------------------
// Search & Filter
// ---------------------------------------------------------------------------

/** Case-insensitive name search, newest first. */
export const searchHikesByName = async (
  db: SQLite.SQLiteDatabase,
  query: string,
): Promise<Hike[]> => {
  const rows = await db.getAllAsync<HikeRow>(
    "SELECT * FROM hikes WHERE LOWER(name) LIKE LOWER('%' || ? || '%') ORDER BY date DESC",
    query,
  );
  return rows.map(toHike);
};

/** Dynamic WHERE builder with positional-? binding (injection safe). */
export const filterHikes = async (
  db: SQLite.SQLiteDatabase,
  filters: FilterParams,
): Promise<Hike[]> => {
  const clauses: string[] = [];
  const values: SQLite.SQLiteBindValue[] = [];

  if (filters.name) {
    clauses.push("LOWER(name) LIKE LOWER('%' || ? || '%')");
    values.push(filters.name);
  }
  if (filters.location) {
    clauses.push("LOWER(location) LIKE LOWER('%' || ? || '%')");
    values.push(filters.location);
  }
  if (filters.dateFrom) {
    clauses.push('date >= ?');
    values.push(filters.dateFrom);
  }
  if (filters.dateTo) {
    clauses.push('date <= ?');
    values.push(filters.dateTo);
  }
  if (filters.minKm !== undefined) {
    clauses.push('length_km >= ?');
    values.push(filters.minKm ?? null);
  }
  if (filters.maxKm !== undefined) {
    clauses.push('length_km <= ?');
    values.push(filters.maxKm ?? null);
  }
  if (filters.difficulty) {
    clauses.push('difficulty = ?');
    values.push(filters.difficulty);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = await db.getAllAsync<HikeRow>(
    `SELECT * FROM hikes ${where} ORDER BY date DESC`,
    values,
  );
  return rows.map(toHike);
};
