/**
 * Naismith-style duration estimation.
 * Mirrors the Android DurationCalculator exactly.
 */
import {
  AUTO_DURATION_MAX_MINUTES,
  AUTO_DURATION_MINUTES_PER_KM,
  AUTO_DURATION_MULTIPLIERS,
} from './constants';

/**
 * Estimated walking time for a hike.
 * @param lengthKm   distance in kilometres
 * @param difficulty one of Easy / Moderate / Hard / Expert
 * @returns estimated minutes, capped at 12h (720), 0 for non-positive length
 */
export const estimateMinutes = (
  lengthKm: number,
  difficulty: string,
): number => {
  if (lengthKm <= 0) return 0;
  const raw =
    lengthKm *
    AUTO_DURATION_MINUTES_PER_KM *
    (AUTO_DURATION_MULTIPLIERS[difficulty] ?? 1.0);
  return Math.min(Math.round(raw), AUTO_DURATION_MAX_MINUTES);
};

/**
 * Format minutes as a compact duration label.
 * @param minutes duration in minutes
 * @returns e.g. "2h 36m", "45m", "3h", "0m"
 */
export const formatMinutes = (minutes: number): string => {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

/**
 * Compare estimated vs actual duration.
 * @returns "" when no actual, "On pace", "Slower than estimated" or
 *          "Faster than estimated"
 */
export const getDurationDelta = (est: number, actual: number): string => {
  if (actual <= 0) return '';
  const diff = actual - est;
  if (Math.abs(diff) < 10) return 'On pace';
  return diff > 0 ? 'Slower than estimated' : 'Faster than estimated';
};
