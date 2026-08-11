/**
 * Observation domain types — mirrors of the `observations` table schema.
 *
 * Field-level rules from plan §3 (lines 225-235). An observation is
 * always scoped to a hike via `hikeId`.
 */

/** A fully-materialized observation row. */
export interface Observation {
  id: number;
  /** Owning hike — cascade-deleted with it. */
  hikeId: number;
  /** Required. */
  title: string;
  /** Required, HH:mm. */
  obsTime: string;
  comment?: string;
  stepCount?: number;
  /** Permanent file:// URI. */
  photoUri?: string;
  /** Auto-filled from weather on mount. */
  temperatureCelsius?: number;
  /** Dirty flag — false once synced to Firebase. */
  isSynced: boolean;
}

/** Payload for creating an observation — everything except `id`, `isSynced` optional. */
export type ObservationInput = Omit<Observation, 'id' | 'isSynced'> & { isSynced?: boolean };

/** Payload for updating an observation — every field optional. */
export type ObservationUpdate = Partial<Omit<Observation, 'id' | 'hikeId'>>;
