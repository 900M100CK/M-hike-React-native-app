/**
 * Live weather strip for HikeListScreen.
 *
 * Fetches current weather on every screen focus via useFocusEffect (plan
 * p.550). Tries the GPS position through captureCurrentLocation first and
 * falls back to Hanoi (WEATHER_FALLBACK_*) when permission is denied or the
 * fix is unavailable (plan p.551). Renders the one-line summary from
 * weatherService, e.g. "27.3°C • ☀️ Clear sky / Sunny"; the service never
 * throws, so network failures surface as an inline "Unable to fetch weather"
 * message instead of crashing the list.
 */
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Icon } from 'react-native-paper';
import { fetchCurrentWeather } from '../services/weatherService';
import { captureCurrentLocation } from '../utils/imageUtils';
import {
  WEATHER_FALLBACK_LATITUDE,
  WEATHER_FALLBACK_LONGITUDE,
} from '../utils/constants';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

export const WeatherBanner = () => {
  const [weather, setWeather] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const load = async () => {
        const coords = await captureCurrentLocation();
        const lat = coords?.latitude ?? WEATHER_FALLBACK_LATITUDE;
        const lon = coords?.longitude ?? WEATHER_FALLBACK_LONGITUDE;
        const summary = await fetchCurrentWeather(lat, lon);
        if (active) setWeather(summary);
      };

      void load();

      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <View
      style={styles.banner}
      accessibilityRole="text"
      accessibilityLabel={weather ?? 'Loading weather'}
      accessibilityLiveRegion="polite"
    >
      <View
        accessibilityRole="image"
        accessibilityLabel={weather ?? 'Current weather'}
      >
        <Icon source="weather-partly-cloudy" size={20} color={colors.onSurfaceVariant} />
      </View>
      <Text style={styles.text} numberOfLines={1}>
        {weather ?? 'Loading weather…'}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: spacing.md,
    backgroundColor: colors.surfaceVariant,
  },
  text: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
    flexShrink: 1,
  },
});
