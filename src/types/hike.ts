/**
 * Hiking domain types — exact mirrors of the `hikes` table schema.
 *
 * Field-level rules come from plan §3 (lines 188-223) and are encoded
 * as TSDoc constraints. All snake_case DB columns are mapped to
 * camelCase here.
 */

export type Difficulty = 'Easy' | 'Moderate' | 'Hard' | 'Expert';

export type WeatherCondition =
  | 'Sunny'
  | 'Partly Cloudy'
  | 'Cloudy'
  | 'Rain'
  | 'Snow'
  | 'Wind'
  | 'Fog'
  | 'Storm';

export type WindLevel = 'Calm' | 'Light' | 'Moderate' | 'Strong' | 'Gale';

/** A fully-materialized hike row. */
export interface Hike {
  id: number;
  /** Required, 1–100 chars. */
  name: string;
  /** Required. */
  location: string;
  /** Required, YYYY-MM-DD. */
  date: string;
  /** Required. */
  parkingAvailable: boolean;
  /** Required, 0.1–500. */
  lengthKm: number;
  /** Required. */
  difficulty: Difficulty;
  /** Optional, max 500 chars. */
  description?: string;
  /** Optional. */
  customField1?: string;
  /** Optional. */
  customField2?: string;
  /** Firebase UID. */
  userId?: string;
  /** Dirty flag — false once synced to Firebase. */
  isSynced: boolean;
  latitude?: number;
  longitude?: number;
  photoUri?: string;
  /** Auto-computed, default 0. */
  estimatedDurationMin: number;
  /** User-entered, default 0. */
  actualDurationMin: number;
  weatherCondition?: WeatherCondition;
  weatherNotes?: string;
  /** 1–5, undefined if not rated. */
  trailRating?: number;
  trailNotes?: string;
}

/** Payload for creating a hike — everything except the DB-assigned id. */
export type HikeInput = Omit<Hike, 'id'>;

/** Payload for updating a hike — every field optional. */
export type HikeUpdate = Partial<Omit<Hike, 'id'>>;

/** Filters accepted by `filterHikes` (plan §Feature D, lines 304-313). */
export interface FilterParams {
  /** Partial, case-insensitive match on name. */
  name?: string;
  /** Partial, case-insensitive match on location. */
  location?: string;
  /** Inclusive start of date range, YYYY-MM-DD. */
  dateFrom?: string;
  /** Inclusive end of date range, YYYY-MM-DD. */
  dateTo?: string;
  /** Minimum length in km. */
  minKm?: number;
  /** Maximum length in km. */
  maxKm?: number;
  difficulty?: Difficulty;
}
