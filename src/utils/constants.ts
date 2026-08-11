/**
 * Shared application constants.
 */
import Constants from 'expo-constants';
import type { Difficulty, WeatherCondition } from '../types';

// Mapbox token injected via app.json `extra.mapboxToken`.
// Left as a placeholder by default — the map screen only renders when a
// real token is present.
export const MAPBOX_ACCESS_TOKEN: string =
  process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ??
  (Constants.expoConfig?.extra?.mapboxToken as string | undefined) ??
  '';

// Camera / map defaults.
export const MAP_DEFAULT_ZOOM = 14;
export const MAP_MARKER_COLOR = '#386A1F';
export const MAP_FALLBACK_CENTER: [number, number] = [105.8542, 21.0285];

// Open-Meteo fallback location used when GPS permission is denied.
export const WEATHER_FALLBACK_LATITUDE = 21.0285;
export const WEATHER_FALLBACK_LONGITUDE = 105.8542;

// Duration calculator — matches Android logic exactly.
export const AUTO_DURATION_MINUTES_PER_KM = 12;
export const AUTO_DURATION_MAX_MINUTES = 720; // 12h cap

// Multipliers per difficulty for the Naismith-style estimate.
export const AUTO_DURATION_MULTIPLIERS: Record<string, number> = {
  Easy: 1.0,
  Moderate: 1.3,
  Hard: 1.6,
  Expert: 2.0,
};

// Photo storage.
export const PHOTO_DIRECTORY_NAME = 'photos';

// Options arrays for forms and filters
export const DIFFICULTY_OPTIONS: Difficulty[] = ['Easy', 'Moderate', 'Hard', 'Expert'];
export const WEATHER_CONDITION_OPTIONS: WeatherCondition[] = [
  'Sunny',
  'Partly Cloudy',
  'Cloudy',
  'Rain',
  'Snow',
  'Wind',
  'Fog',
  'Storm',
];

// Sync — Firebase updates are queued in batches of this many hikes.
export const SYNC_BATCH_SIZE = 20;
