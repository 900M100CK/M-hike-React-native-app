/**
 * Client-side form validation.
 * Mirrors the contract used in __tests__/validation.test.ts:
 * every function returns `{ valid, errors }` where `errors` holds
 * user-facing messages (red text below each field).
 */
import type { HikeInput, ObservationInput } from '../types';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

// YYYY-MM-DD (e.g. "2025-07-04") — year/month/day ranges enforced below.
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
// HH:mm, 24h clock (e.g. "14:05").
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Check a YYYY-MM-DD string is a real calendar date.
 */
const isRealDate = (value: string): boolean => {
  if (!DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

/**
 * Validate a hike form payload (name, date, length, description,
 * lat/lon, trail rating).
 */
export const validateHikeInput = (input: HikeInput): ValidationResult => {
  const errors: string[] = [];

  if (!input.name || input.name.trim().length === 0) {
    errors.push('Name is required');
  } else if (input.name.length > 100) {
    errors.push('Name must be 100 characters or fewer');
  }

  if (!input.location || input.location.trim().length === 0) {
    errors.push('Location is required');
  }

  if (!input.date || input.date.trim().length === 0) {
    errors.push('Date is required');
  } else if (!isRealDate(input.date)) {
    errors.push('Date must be in YYYY-MM-DD format');
  }

  if (typeof input.parkingAvailable !== 'boolean') {
    errors.push('Parking availability is required');
  }

  if (!Number.isFinite(input.lengthKm)) {
    errors.push('Length is required');
  } else if (input.lengthKm < 0.1 || input.lengthKm > 500) {
    errors.push('Length must be between 0.1 and 500 km');
  }

  if (
    !input.difficulty ||
    !['Easy', 'Moderate', 'Hard', 'Expert'].includes(input.difficulty)
  ) {
    errors.push('Difficulty is required');
  }

  if (input.description && input.description.length > 500) {
    errors.push('Description must be 500 characters or fewer');
  }

  if (input.latitude !== undefined && !Number.isFinite(input.latitude)) {
    errors.push('Latitude must be a number');
  } else if (
    input.latitude !== undefined &&
    (input.latitude < -90 || input.latitude > 90)
  ) {
    errors.push('Latitude must be between -90 and 90');
  }

  if (input.longitude !== undefined && !Number.isFinite(input.longitude)) {
    errors.push('Longitude must be a number');
  } else if (
    input.longitude !== undefined &&
    (input.longitude < -180 || input.longitude > 180)
  ) {
    errors.push('Longitude must be between -180 and 180');
  }

  if (input.trailRating !== undefined && !Number.isFinite(input.trailRating)) {
    errors.push('Trail rating must be a number');
  } else if (
    input.trailRating !== undefined &&
    (input.trailRating < 1 || input.trailRating > 5)
  ) {
    errors.push('Trail rating must be between 1 and 5');
  }

  return { valid: errors.length === 0, errors };
};

/**
 * Validate an observation form payload (plan: title, obsTime HH:mm).
 */
export const validateObservationInput = (
  input: ObservationInput,
): ValidationResult => {
  const errors: string[] = [];

  if (!input.title || input.title.trim().length === 0) {
    errors.push('Title is required');
  }

  if (!input.obsTime || input.obsTime.trim().length === 0) {
    errors.push('Time is required');
  } else if (!TIME_PATTERN.test(input.obsTime)) {
    errors.push('Time must be in HH:mm format');
  }

  return { valid: errors.length === 0, errors };
};
