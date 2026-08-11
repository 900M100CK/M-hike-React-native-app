/**
 * SQL schema — verbatim from plan §3 (lines 138-186).
 *
 * Deliberately kept free of TS types: this module is the single source
 * of truth for raw SQL strings only; the ORM-agnostic mapping layer
 * lives in database/queries.ts.
 */

export const CREATE_HIKES_TABLE = `
  CREATE TABLE IF NOT EXISTS hikes (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    name                   TEXT NOT NULL,
    location               TEXT NOT NULL,
    date                   TEXT NOT NULL,
    parking_available      INTEGER NOT NULL DEFAULT 0,
    length_km              REAL NOT NULL,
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
  )
`;

export const CREATE_OBSERVATIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS observations (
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
  )
`;

export const CREATE_OBSERVATIONS_INDEX = `
  CREATE INDEX IF NOT EXISTS idx_observations_hike_id ON observations(hike_id)
`;

/** Migration v3 -> v4 (adds extended observation fields + sync flag). */
export const MIGRATION_3_4 = [
  'ALTER TABLE observations ADD COLUMN step_count INTEGER',
  'ALTER TABLE observations ADD COLUMN photo_uri TEXT',
  'ALTER TABLE observations ADD COLUMN temperature_celsius REAL',
  'ALTER TABLE observations ADD COLUMN is_synced INTEGER NOT NULL DEFAULT 0',
] as const;

/**
 * Migration dictionary keyed by starting schema version.
 */
export const MIGRATIONS: Record<number, readonly string[]> = {
  0: [],
  1: [],
  2: [],
  3: MIGRATION_3_4,
};
