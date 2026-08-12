/**
 * Hike Map Screen.
 *
 * Renders Mapbox outdoors map with GPS marker for the hike.
 * - Uses native @rnmapbox/maps if native binaries are linked.
 * - Uses Mapbox GL JS (v3) in WebView / web container for universal support on Expo Go and Web.
 */
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { getDatabase } from '../database/db';
import { getHikeById } from '../database/queries';
import type { RootStackParamList } from '../navigation/types';
import { useHikeStore } from '../store/hikeStore';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import type { Hike } from '../types';

import { MAPBOX_ACCESS_TOKEN } from '../utils/constants';

let MapboxGL: any = null;
let mapboxAvailable = false;

try {
  const mb = require('@rnmapbox/maps');
  MapboxGL = mb.default || mb;
  if (MapboxGL && typeof MapboxGL.setAccessToken === 'function') {
    MapboxGL.setAccessToken(MAPBOX_ACCESS_TOKEN);
    mapboxAvailable = true;
  }
} catch {
  mapboxAvailable = false;
}

type Props = NativeStackScreenProps<RootStackParamList, 'HikeMap'>;

export default function HikeMapScreen({ navigation, route }: Props) {
  const { hikeId, isOnline, latitude, longitude, name } = route.params;
  const hikes = useHikeStore((s) => s.hikes);

  const [hike, setHike] = useState<Hike | null>(() => {
    if (isOnline) {
      return {
        id: hikeId,
        name: name || 'Online Hike',
        location: 'Public Location',
        date: '',
        parkingAvailable: false,
        lengthKm: 0,
        difficulty: 'Easy',
        isSynced: true,
        estimatedDurationMin: 0,
        actualDurationMin: 0,
        latitude: latitude,
        longitude: longitude,
      } as Hike;
    }
    return hikes.find((h) => h.id === hikeId) ?? null;
  });
  const [loading, setLoading] = useState(hike == null);

  useEffect(() => {
    if (isOnline || hike != null) return;

    getDatabase()
      .then((db) => getHikeById(db, hikeId))
      .then((row) => {
        if (row) {
          setHike(row);
        } else {
          Alert.alert('Hike Not Found', 'Could not locate hike coordinates.');
          navigation.goBack();
        }
      })
      .catch(() => {
        Alert.alert('Error', 'Failed to load hike details.');
        navigation.goBack();
      })
      .finally(() => setLoading(false));
  }, [hike, hikeId, isOnline, navigation]);

  useEffect(() => {
    if (!loading && hike) {
      if (hike.latitude == null || hike.longitude == null) {
        Alert.alert(
          'No GPS Location',
          'This hike record does not have saved GPS coordinates.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    }
  }, [hike, loading, navigation]);

  if (loading || !hike) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (hike.latitude == null || hike.longitude == null) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>No GPS location saved for this hike.</Text>
      </View>
    );
  }

  const coordinates: [number, number] = [hike.longitude, hike.latitude];

  // Render native Mapbox if linked (e.g. npx expo run:android)
  if (mapboxAvailable && MapboxGL?.MapView) {
    try {
      return (
        <View style={styles.screen}>
          <MapboxGL.MapView style={styles.map} styleURL={MapboxGL.StyleURL.Outdoors}>
            <MapboxGL.Camera
              zoomLevel={14}
              centerCoordinate={coordinates}
              animationMode="flyTo"
              animationDuration={1000}
            />
            <MapboxGL.PointAnnotation id="hikeMarker" coordinate={coordinates}>
              <View style={styles.markerContainer}>
                <View style={styles.markerPin} />
                <Text style={styles.markerTitle}>{hike.name}</Text>
              </View>
            </MapboxGL.PointAnnotation>
          </MapboxGL.MapView>

          <View style={styles.infoOverlay}>
            <Text style={styles.infoTitle}>{hike.name}</Text>
            <Text style={styles.infoSub}>
              {hike.location} • {hike.latitude.toFixed(4)}, {hike.longitude.toFixed(4)}
            </Text>
          </View>
        </View>
      );
    } catch {
      // Fallback to Mapbox GL JS WebView below
    }
  }

  // Render Mapbox GL JS v3 in WebView (or web iframe) for Expo Go and Web
  const mapboxGlHtml = buildMapboxGlHtml(
    MAPBOX_ACCESS_TOKEN,
    hike.latitude,
    hike.longitude,
    hike.name,
    hike.location
  );

  return (
    <View style={styles.screen}>
      {Platform.OS === 'web' ? (
        <iframe
          title="Mapbox GL JS"
          srcDoc={mapboxGlHtml}
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      ) : (
        <WebView
          originWhitelist={['*']}
          source={{ html: mapboxGlHtml }}
          style={styles.map}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState
          renderLoading={() => (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          )}
        />
      )}

      <View style={styles.infoOverlay}>
        <Text style={styles.infoTitle}>{hike.name}</Text>
        <Text style={styles.infoSub}>
          📍 {hike.location} • {hike.latitude.toFixed(4)}°, {hike.longitude.toFixed(4)}°
        </Text>
      </View>
    </View>
  );
}

function escapeJs(str: string): string {
  return (str || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, ' ');
}

function buildMapboxGlHtml(
  accessToken: string,
  latitude: number,
  longitude: number,
  title: string,
  location: string
): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.2.0/mapbox-gl.css" rel="stylesheet">
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.2.0/mapbox-gl.js"></script>
  <style>
    * { box-sizing: border-box; }
    body, html { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    #map { width: 100%; height: 100%; }
    .mapboxgl-popup-content { padding: 12px 16px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
    .popup-title { font-weight: bold; font-size: 15px; color: #1C1B1F; margin-bottom: 4px; }
    .popup-sub { font-size: 13px; color: #55624C; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    mapboxgl.accessToken = '${accessToken}';
    const map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: [${longitude}, ${latitude}],
      zoom: 14,
      pitch: 30
    });

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }));

    const popupHtml = '<div class="popup-title">${escapeJs(title)}</div><div class="popup-sub">${escapeJs(location)}</div>';
    
    const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(popupHtml);

    new mapboxgl.Marker({ color: '#386A1F' })
      .setLngLat([${longitude}, ${latitude}])
      .setPopup(popup)
      .addTo(map);

    // Auto open popup after map loads
    map.on('load', () => {
      popup.addTo(map);
    });
  </script>
</body>
</html>
`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  map: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  errorText: { ...typography.bodyMedium, color: colors.error, padding: spacing.lg },
  markerContainer: { alignItems: 'center' },
  markerPin: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  markerTitle: {
    ...typography.labelSmall,
    color: colors.primary,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: spacing.xs,
    marginTop: 2,
    overflow: 'hidden',
  },
  infoOverlay: {
    position: 'absolute',
    bottom: spacing.xl,
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: spacing.md,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  infoTitle: { ...typography.titleMedium, color: colors.onSurface },
  infoSub: { ...typography.bodySmall, color: colors.onSurfaceVariant, marginTop: 2 },
});
