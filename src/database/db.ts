/**
 * Database bootstrap — v57 expo-sqlite async API.
 *
 * Opens the single app database, enables WAL + foreign keys, creates tables,
 * and automatically verifies/migrates missing columns for full schema compatibility.
 */
import * as SQLite from 'expo-sqlite';

import {
  CREATE_HIKES_TABLE,
  CREATE_OBSERVATIONS_TABLE,
  CREATE_OBSERVATIONS_INDEX,
  MIGRATIONS,
} from './schema';

export const DATABASE_NAME = 'mhike.db';

/** Current schema version */
export const SCHEMA_VERSION = 4;

let database: SQLite.SQLiteDatabase | null = null;

/**
 * Open (and lazily initialize) the app database exactly once.
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (database) {
    return database;
  }

  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await initialize(db);
  database = db;
  return db;
}

/**
 * Close the database and reset the singleton.
 */
export async function closeDatabase(): Promise<void> {
  if (database) {
    await database.closeAsync();
    database = null;
  }
}

/**
 * Ensures all required columns exist on an existing SQLite table,
 * safely altering the table if created under an older schema.
 */
async function ensureHikesColumns(db: SQLite.SQLiteDatabase): Promise<void> {
  const requiredColumns: [string, string][] = [
    ['parking_available', 'INTEGER NOT NULL DEFAULT 0'],
    ['length_km', 'REAL NOT NULL DEFAULT 0'],
    ['custom_field_1', 'TEXT'],
    ['custom_field_2', 'TEXT'],
    ['user_id', 'TEXT'],
    ['is_synced', 'INTEGER NOT NULL DEFAULT 0'],
    ['latitude', 'REAL'],
    ['longitude', 'REAL'],
    ['photo_uri', 'TEXT'],
    ['estimated_duration_min', 'INTEGER NOT NULL DEFAULT 0'],
    ['actual_duration_min', 'INTEGER NOT NULL DEFAULT 0'],
    ['weather_condition', 'TEXT'],
    ['weather_notes', 'TEXT'],
    ['trail_rating', 'INTEGER'],
    ['trail_notes', 'TEXT'],
  ];

  for (const [colName, colType] of requiredColumns) {
    try {
      await db.execAsync(`ALTER TABLE hikes ADD COLUMN ${colName} ${colType}`);
    } catch (e) {
      // Column already exists or legacy table up to date
    }
  }

  // Copy data from legacy camelCase columns if present in existing databases
  const legacyUpdates = [
    'UPDATE hikes SET user_id = userId WHERE (user_id IS NULL OR user_id = "") AND userId IS NOT NULL',
    'UPDATE hikes SET is_synced = isSynced WHERE is_synced = 0 AND isSynced IS NOT NULL',
    'UPDATE hikes SET parking_available = parkingAvailable WHERE parking_available = 0 AND parkingAvailable IS NOT NULL',
    'UPDATE hikes SET length_km = length WHERE (length_km = 0 OR length_km IS NULL) AND length IS NOT NULL',
    'UPDATE hikes SET photo_uri = photoUri WHERE photo_uri IS NULL AND photoUri IS NOT NULL',
    'UPDATE hikes SET estimated_duration_min = estimatedDurationMin WHERE estimated_duration_min = 0 AND estimatedDurationMin IS NOT NULL',
    'UPDATE hikes SET actual_duration_min = actualDurationMin WHERE actual_duration_min = 0 AND actualDurationMin IS NOT NULL',
    'UPDATE hikes SET weather_condition = weatherCondition WHERE weather_condition IS NULL AND weatherCondition IS NOT NULL',
    'UPDATE hikes SET weather_notes = weatherNotes WHERE weather_notes IS NULL AND weatherNotes IS NOT NULL',
    'UPDATE hikes SET trail_rating = trailRating WHERE trail_rating IS NULL AND trailRating IS NOT NULL',
    'UPDATE hikes SET trail_notes = trailNotes WHERE trail_notes IS NULL AND trailNotes IS NOT NULL',
  ];

  for (const sql of legacyUpdates) {
    try {
      await db.execAsync(sql);
    } catch {
      // Legacy column does not exist, safely ignore
    }
  }

  // Drop legacy camelCase columns to prevent NOT NULL constraint failures when inserting new rows
  const legacyColumnsToDrop = [
    'parkingAvailable',
    'isSynced',
    'userId',
    'photoUri',
    'estimatedDurationMin',
    'actualDurationMin',
    'weatherCondition',
    'weatherNotes',
    'trailRating',
    'trailNotes',
    'length',
  ];

  for (const col of legacyColumnsToDrop) {
    try {
      await db.execAsync(`ALTER TABLE hikes DROP COLUMN ${col}`);
    } catch {
      // Column does not exist or drop column not supported, safely ignore
    }
  }

  // Self-heal: If legacy camelCase NOT NULL columns (hikeId or parkingAvailable) still exist in old database files, recreate table cleanly
  try {
    const tableInfo = await db.getAllAsync<{ name: string }>('PRAGMA table_info(hikes)');
    const colNames = tableInfo.map((c) => c.name.toLowerCase());
    if (colNames.includes('parkingavailable') || colNames.includes('issynced') || colNames.includes('userid')) {
      const hasParkingAvail = colNames.includes('parkingavailable') ? 'parkingAvailable' : 'NULL';
      const hasLength = colNames.includes('length') ? 'length' : 'NULL';
      const hasUserId = colNames.includes('userid') ? 'userId' : 'NULL';
      const hasIsSynced = colNames.includes('issynced') ? 'isSynced' : 'NULL';
      const hasPhotoUri = colNames.includes('photouri') ? 'photoUri' : 'NULL';
      const hasEst = colNames.includes('estimateddurationmin') ? 'estimatedDurationMin' : 'NULL';
      const hasAct = colNames.includes('actualdurationmin') ? 'actualDurationMin' : 'NULL';
      const hasWC = colNames.includes('weathercondition') ? 'weatherCondition' : 'NULL';
      const hasWN = colNames.includes('weathernotes') ? 'weatherNotes' : 'NULL';
      const hasTR = colNames.includes('trailrating') ? 'trailRating' : 'NULL';
      const hasTN = colNames.includes('trailnotes') ? 'trailNotes' : 'NULL';

      await db.execAsync(`
        PRAGMA foreign_keys = OFF;
        CREATE TABLE IF NOT EXISTS hikes_clean (
          id                     INTEGER PRIMARY KEY AUTOINCREMENT,
          name                   TEXT NOT NULL,
          location               TEXT NOT NULL,
          date                   TEXT NOT NULL,
          parking_available      INTEGER NOT NULL DEFAULT 0,
          length_km              REAL NOT NULL DEFAULT 0,
          difficulty             TEXT NOT NULL,
          description            TEXT,
          custom_field_1         TEXT,
          custom_field_2         TEXT,
          user_id                TEXT,
          is_synced              INTEGER NOT NULL DEFAULT 0,
          latitude               REAL,
          longitude              REAL,
          photo_uri              TEXT,
          estimated_duration_min INTEGER NOT NULL DEFAULT 0,
          actual_duration_min    INTEGER NOT NULL DEFAULT 0,
          weather_condition      TEXT,
          weather_notes          TEXT,
          trail_rating           INTEGER,
          trail_notes            TEXT
        );
        INSERT INTO hikes_clean (
          id, name, location, date, parking_available, length_km, difficulty,
          description, custom_field_1, custom_field_2, user_id, is_synced,
          latitude, longitude, photo_uri, estimated_duration_min,
          actual_duration_min, weather_condition, weather_notes, trail_rating,
          trail_notes
        )
        SELECT 
          id, name, location, date,
          COALESCE(parking_available, ${hasParkingAvail}, 0),
          COALESCE(length_km, ${hasLength}, 0),
          difficulty, description, custom_field_1, custom_field_2,
          COALESCE(user_id, ${hasUserId}),
          COALESCE(is_synced, ${hasIsSynced}, 0),
          latitude, longitude,
          COALESCE(photo_uri, ${hasPhotoUri}),
          COALESCE(estimated_duration_min, ${hasEst}, 0),
          COALESCE(actual_duration_min, ${hasAct}, 0),
          COALESCE(weather_condition, ${hasWC}),
          COALESCE(weather_notes, ${hasWN}),
          COALESCE(trail_rating, ${hasTR}),
          COALESCE(trail_notes, ${hasTN})
        FROM hikes;
        DROP TABLE hikes;
        ALTER TABLE hikes_clean RENAME TO hikes;
        PRAGMA foreign_keys = ON;
      `);
    }
  } catch (e) {
    // Table is already clean
  }
}

async function ensureObservationsColumns(db: SQLite.SQLiteDatabase): Promise<void> {
  const requiredColumns: [string, string][] = [
    ['hike_id', 'INTEGER'],
    ['title', 'TEXT'],
    ['obs_time', 'TEXT'],
    ['comment', 'TEXT'],
    ['step_count', 'INTEGER'],
    ['photo_uri', 'TEXT'],
    ['temperature_celsius', 'REAL'],
    ['is_synced', 'INTEGER NOT NULL DEFAULT 0'],
  ];

  for (const [colName, colType] of requiredColumns) {
    try {
      await db.execAsync(`ALTER TABLE observations ADD COLUMN ${colName} ${colType}`);
    } catch (e) {
      // Column already exists
    }
  }

  const legacyUpdates = [
    'UPDATE observations SET hike_id = hikeId WHERE hike_id IS NULL AND hikeId IS NOT NULL',
    'UPDATE observations SET obs_time = time WHERE (obs_time IS NULL OR obs_time = "") AND time IS NOT NULL',
    'UPDATE observations SET step_count = stepCount WHERE step_count IS NULL AND stepCount IS NOT NULL',
    'UPDATE observations SET photo_uri = photoUri WHERE photo_uri IS NULL AND photoUri IS NOT NULL',
    'UPDATE observations SET temperature_celsius = temperatureCelsius WHERE temperature_celsius IS NULL AND temperatureCelsius IS NOT NULL',
    'UPDATE observations SET is_synced = isSynced WHERE is_synced = 0 AND isSynced IS NOT NULL',
  ];

  for (const sql of legacyUpdates) {
    try {
      await db.execAsync(sql);
    } catch {
      // Legacy column does not exist
    }
  }

  // Drop legacy camelCase columns to prevent NOT NULL constraint failures when inserting new rows
  const legacyColumnsToDrop = [
    'hikeId',
    'obsTime',
    'stepCount',
    'photoUri',
    'temperatureCelsius',
    'isSynced',
    'time',
  ];

  for (const col of legacyColumnsToDrop) {
    try {
      await db.execAsync(`ALTER TABLE observations DROP COLUMN ${col}`);
    } catch {
      // Column does not exist or drop column not supported
    }
  }

  // Self-heal: If legacy camelCase NOT NULL columns (hikeId) still exist in old database files, recreate table cleanly
  try {
    const tableInfo = await db.getAllAsync<{ name: string }>('PRAGMA table_info(observations)');
    const colNames = tableInfo.map((c) => c.name.toLowerCase());
    if (colNames.includes('hikeid') || colNames.includes('obstime') || colNames.includes('issynced')) {
      const hasHikeId = colNames.includes('hikeid') ? 'hikeId' : 'NULL';
      const hasTime = colNames.includes('time') ? 'time' : 'NULL';
      const hasStepCount = colNames.includes('stepcount') ? 'stepCount' : 'NULL';
      const hasPhotoUri = colNames.includes('photouri') ? 'photoUri' : 'NULL';
      const hasTemp = colNames.includes('temperaturecelsius') ? 'temperatureCelsius' : 'NULL';
      const hasIsSynced = colNames.includes('issynced') ? 'isSynced' : 'NULL';

      await db.execAsync(`
        PRAGMA foreign_keys = OFF;
        CREATE TABLE IF NOT EXISTS observations_clean (
          id                   INTEGER PRIMARY KEY AUTOINCREMENT,
          hike_id              INTEGER NOT NULL,
          title                TEXT NOT NULL,
          obs_time             TEXT NOT NULL,
          comment              TEXT,
          step_count           INTEGER,
          photo_uri            TEXT,
          temperature_celsius  REAL,
          is_synced            INTEGER NOT NULL DEFAULT 0,
          FOREIGN KEY(hike_id) REFERENCES hikes(id) ON DELETE CASCADE
        );
        INSERT INTO observations_clean (
          id, hike_id, title, obs_time, comment, step_count, photo_uri, temperature_celsius, is_synced
        )
        SELECT 
          id,
          COALESCE(hike_id, ${hasHikeId}, 1),
          title,
          COALESCE(obs_time, ${hasTime}, '00:00'),
          comment,
          COALESCE(step_count, ${hasStepCount}),
          COALESCE(photo_uri, ${hasPhotoUri}),
          COALESCE(temperature_celsius, ${hasTemp}),
          COALESCE(is_synced, ${hasIsSynced}, 0)
        FROM observations;
        DROP TABLE observations;
        ALTER TABLE observations_clean RENAME TO observations;
        CREATE INDEX IF NOT EXISTS idx_observations_hike_id ON observations(hike_id);
        PRAGMA foreign_keys = ON;
      `);
    }
  } catch (e) {
    // Table is already clean
  }
}

/**
 * Apply the DDL + migration ladder safely.
 */
async function initialize(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  // Create tables if they do not exist
  await db.execAsync(CREATE_HIKES_TABLE);
  await db.execAsync(CREATE_OBSERVATIONS_TABLE);

  // Self-heal and migrate any missing columns from legacy database files
  await ensureHikesColumns(db);
  await ensureObservationsColumns(db);

  // Create index safely after column self-healing
  try {
    await db.execAsync(CREATE_OBSERVATIONS_INDEX);
  } catch (e) {
    // Safely catch if index creation note
  }

  const { user_version: currentVersion } =
    (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version')) ?? {
      user_version: 0,
    };
  let version = currentVersion;

  while (version < SCHEMA_VERSION) {
    const nextStatements = MIGRATIONS[version] ?? [];
    if (nextStatements.length > 0) {
      await db.withExclusiveTransactionAsync(async (txn) => {
        for (const statement of nextStatements) {
          try {
            await txn.execAsync(statement);
          } catch {
            // Column already added by ensureColumns
          }
        }
      });
    }
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
