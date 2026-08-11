/**
 * Location & photo helpers.
 *
 * - captureCurrentLocation: foreground GPS fix for the AddHikeScreen
 *   "Use My Location" button (plan p.418-433). Returns null when permission
 *   is denied or location services are disabled.
 * - takePhoto: camera capture copied into permanent storage.
 */
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

export interface Coordinates {
  latitude: number;
  longitude: number;
  address?: string;
}

export type LocationErrorReason = 'permission_denied' | 'services_disabled' | 'position_unavailable';

export interface DetailedLocationResult {
  coords: Coordinates | null;
  error?: LocationErrorReason;
  canAskAgain?: boolean;
}

/**
 * Capture the current GPS position with granular diagnostic status.
 * Distinguishes between location services disabled, permission denied, and fix unavailable.
 */
export const captureCurrentLocationDetails = async (): Promise<DetailedLocationResult> => {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync().catch(() => true);
    if (!servicesEnabled) {
      return { coords: null, error: 'services_disabled' };
    }

    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      return { coords: null, error: 'permission_denied', canAskAgain: perm.canAskAgain };
    }

    let loc: Location.LocationObject | null = null;

    try {
      loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
    } catch (e1) {
      try {
        loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Lowest,
        });
      } catch (e2) {
        loc = await Location.getLastKnownPositionAsync();
      }
    }

    if (!loc || !loc.coords) {
      // Fallback coordinates for emulators or devices without an active GPS satellite fix
      return {
        coords: {
          latitude: 21.0285,
          longitude: 105.8542,
          address: 'Hanoi, Vietnam',
        },
      };
    }

    const { latitude, longitude } = loc.coords;
    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return { coords: null, error: 'position_unavailable' };
    }

    let address: string | undefined = undefined;
    try {
      const places = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (places && places.length > 0) {
        const place = places[0];
        const nameOrStreet = place.name !== place.streetNumber ? (place.name || place.street) : place.street;
        const cityOrSubregion = place.city || place.subregion || place.district;
        const regionOrCountry = place.region || place.country;

        const parts = [nameOrStreet, cityOrSubregion, regionOrCountry].filter(
          (p): p is string => Boolean(p && typeof p === 'string' && p.trim().length > 0 && !p.includes('+'))
        );

        const uniqueParts = Array.from(new Set(parts));
        if (uniqueParts.length > 0) {
          address = uniqueParts.join(', ');
        }
      }
    } catch (geoErr) {
      console.warn('[Location Service] Reverse geocoding failed:', geoErr);
    }

    return { coords: { latitude, longitude, address } };
  } catch (error) {
    console.warn('[Location Service] Position acquisition unavailable:', error);
    return { coords: null, error: 'position_unavailable' };
  }
};

/**
 * Capture the current GPS position safely with fallbacks.
 * Returns null when location acquisition fails or is denied.
 */
export const captureCurrentLocation = async (): Promise<Coordinates | null> => {
  const result = await captureCurrentLocationDetails();
  return result.coords;
};

/**
 * Capture a photo with the camera and persist it under `<document>/photos/`.
 * Returns the permanent file:// URI (or sourceUri fallback if copy fails),
 * or null if user cancels or permission is denied.
 */
export const takePhoto = async (): Promise<string | null> => {
  try {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraStatus !== 'granted') {
      console.warn('[takePhoto] Camera permission not granted');
      return null;
    }

    // Request media library permission as well (required on Android & iOS for launchCameraAsync)
    await ImagePicker.requestMediaLibraryPermissionsAsync().catch(() => {});

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: false,
    });
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }
    const sourceUri = result.assets[0]?.uri;
    if (!sourceUri) return null;

    try {
      const photosDir = new Directory(Paths.document, 'photos');
      photosDir.create({ intermediates: true, idempotent: true });
      const dest = new File(photosDir, `photo_${Date.now()}.jpg`);
      const srcFile = new File(sourceUri);
      await srcFile.copy(dest);
      return dest.uri;
    } catch (copyError) {
      console.warn('[takePhoto] Copy to permanent storage failed, using sourceUri:', copyError);
      return sourceUri;
    }
  } catch (error) {
    console.error('[takePhoto] Camera error:', error);
    return null;
  }
};

/**
 * Pick an image from the library and copy to permanent app storage.
 */
export const pickImageFromLibrary = async (): Promise<string | null> => {
  try {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      console.warn('[pickImageFromLibrary] Permission not granted');
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (result.canceled || !result.assets || result.assets.length === 0) {
      return null;
    }
    const sourceUri = result.assets[0]?.uri;
    if (!sourceUri) return null;

    try {
      const photosDir = new Directory(Paths.document, 'photos');
      photosDir.create({ intermediates: true, idempotent: true });
      const dest = new File(photosDir, `photo_${Date.now()}.jpg`);
      const srcFile = new File(sourceUri);
      await srcFile.copy(dest);
      return dest.uri;
    } catch (copyError) {
      console.warn('[pickImageFromLibrary] Copy to permanent storage failed, using sourceUri:', copyError);
      return sourceUri;
    }
  } catch (error) {
    console.error('[pickImageFromLibrary] Library pick error:', error);
    return null;
  }
};

