/**
 * Weather helpers.
 *
 * - fetchCurrentWeather: one-line summary ("27.3°C • ☀️ Clear sky / Sunny")
 *   for the WeatherBanner in HikeListScreen (plan p.549-552).
 * - fetchDetailedWeather: numeric temperature for AddObservationScreen,
 *   which pre-fills temperatureCelsius (plan p.554).
 * - translateCode: maps Open-Meteo WMO weather codes to friendly strings.
 */
import {
  WEATHER_FALLBACK_LATITUDE,
  WEATHER_FALLBACK_LONGITUDE,
} from '../utils/constants';

const FALLBACK = {
  lat: WEATHER_FALLBACK_LATITUDE,
  lon: WEATHER_FALLBACK_LONGITUDE,
};

export const fetchCurrentWeather = async (
  lat?: number,
  lon?: number
): Promise<string> => {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat ?? FALLBACK.lat}&longitude=${lon ?? FALLBACK.lon}&current_weather=true`;
    const res = await fetch(url);
    const json = await res.json();
    const w = json.current_weather;
    return `${w.temperature.toFixed(1)}°C • ${translateCode(w.weathercode)}`;
  } catch {
    return 'Unable to fetch weather';
  }
};

export const fetchDetailedWeather = async (
  lat?: number,
  lon?: number
): Promise<{ temperature: number | null }> => {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat ?? FALLBACK.lat}&longitude=${lon ?? FALLBACK.lon}&current_weather=true`;
    const res = await fetch(url);
    const json = await res.json();
    return { temperature: json.current_weather?.temperature ?? null };
  } catch {
    return { temperature: null };
  }
};

/**
 * Map an Open-Meteo WMO weathercode to a friendly string with an icon.
 * Codes not covered by the list fall back to a generic breeze label.
 */
export const translateCode = (code: number): string => {
  if (code === 0) return '☀️ Clear sky / Sunny';
  if ([1].includes(code)) return '🌤️ Mainly clear';
  if ([2].includes(code)) return '⛅ Partly cloudy';
  if ([3].includes(code)) return '☁️ Overcast / Cloudy';
  if ([45, 48].includes(code)) return '🌫️ Foggy';
  if ([51, 53, 55].includes(code)) return '🌦️ Drizzle';
  if ([56, 57].includes(code)) return '🌧️ Freezing drizzle';
  if ([61, 63, 65].includes(code)) return '🌧️ Rain';
  if ([66, 67].includes(code)) return '🌧️ Freezing rain';
  if ([71, 73, 75].includes(code)) return '❄️ Snow';
  if ([77].includes(code)) return '❄️ Snow grains';
  if ([80, 81, 82].includes(code)) return '🌧️ Showers';
  if ([85, 86].includes(code)) return '❄️ Snow showers';
  if ([95, 96, 99].includes(code)) return '🌩️ Thunderstorm';
  return '🌬️ Breezy';
};
