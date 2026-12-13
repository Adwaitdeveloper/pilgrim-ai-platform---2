import {
  evaluateWeatherMatch,
  type WeatherFormulationMatch,
  type WeatherSnapshot,
} from './ruleEngine.ts';

/* ============================================================================
 * LIVE OPEN-METEO WEATHER + NOMINATIM REVERSE-GEOCODING SERVICE (100% KEYLESS)
 * Fetches real-time temperature_2m, apparent_temperature, relative_humidity_2m,
 * and uv_index directly from https://api.open-meteo.com/v1/forecast and
 * reverse-geocodes live GPS coordinates via OpenStreetMap Nominatim.
 * ========================================================================== */

export interface IndianCityHub {
  id: string;
  city: string;
  state: string;
  climateTag: string;
  lat: number;
  lon: number;
  mapX: number;
  mapY: number;
  baseline: {
    tempC: number;
    apparentTempC: number;
    humidityPct: number;
    uvIndex: number;
    conditionLabel: string;
  };
}

export const INDIAN_CITY_HUBS: IndianCityHub[] = [
  {
    id: 'mumbai',
    city: 'Mumbai',
    state: 'Maharashtra',
    climateTag: 'Coastal Humid',
    lat: 19.076,
    lon: 72.8777,
    mapX: 118,
    mapY: 286,
    baseline: {
      tempC: 31.8,
      apparentTempC: 35.4,
      humidityPct: 81,
      uvIndex: 7.4,
      conditionLabel: 'Warm & Humid',
    },
  },
  {
    id: 'pune',
    city: 'Pune',
    state: 'Maharashtra',
    climateTag: 'Deccan Plateau',
    lat: 18.5204,
    lon: 73.8567,
    mapX: 132,
    mapY: 298,
    baseline: {
      tempC: 33.4,
      apparentTempC: 34.1,
      humidityPct: 42,
      uvIndex: 8.1,
      conditionLabel: 'Warm & Breezy',
    },
  },
  {
    id: 'delhi',
    city: 'Delhi NCR',
    state: 'Delhi',
    climateTag: 'Northern Plains',
    lat: 28.6139,
    lon: 77.209,
    mapX: 171,
    mapY: 158,
    baseline: {
      tempC: 36.2,
      apparentTempC: 37.8,
      humidityPct: 28,
      uvIndex: 8.8,
      conditionLabel: 'Dry & Sunny',
    },
  },
  {
    id: 'bengaluru',
    city: 'Bengaluru',
    state: 'Karnataka',
    climateTag: 'Temperate Plateau',
    lat: 12.9716,
    lon: 77.5946,
    mapX: 174,
    mapY: 368,
    baseline: {
      tempC: 27.2,
      apparentTempC: 28.0,
      humidityPct: 56,
      uvIndex: 7.0,
      conditionLabel: 'Partly Cloudy',
    },
  },
  {
    id: 'hyderabad',
    city: 'Hyderabad',
    state: 'Telangana',
    climateTag: 'Deccan Warm-Dry',
    lat: 17.385,
    lon: 78.4867,
    mapX: 186,
    mapY: 310,
    baseline: {
      tempC: 34.0,
      apparentTempC: 35.2,
      humidityPct: 44,
      uvIndex: 8.4,
      conditionLabel: 'Warm & Clear',
    },
  },
  {
    id: 'jaipur',
    city: 'Jaipur',
    state: 'Rajasthan',
    climateTag: 'Semi-Arid West',
    lat: 26.9124,
    lon: 75.7873,
    mapX: 150,
    mapY: 184,
    baseline: {
      tempC: 38.4,
      apparentTempC: 39.2,
      humidityPct: 22,
      uvIndex: 9.4,
      conditionLabel: 'Dry Heat',
    },
  },
  {
    id: 'chennai',
    city: 'Chennai',
    state: 'Tamil Nadu',
    climateTag: 'Tropical Coastal',
    lat: 13.0827,
    lon: 80.2707,
    mapX: 208,
    mapY: 366,
    baseline: {
      tempC: 34.1,
      apparentTempC: 38.6,
      humidityPct: 79,
      uvIndex: 8.9,
      conditionLabel: 'Hot & Humid',
    },
  },
  {
    id: 'kolkata',
    city: 'Kolkata',
    state: 'West Bengal',
    climateTag: 'Gangetic Humid',
    lat: 22.5726,
    lon: 88.3639,
    mapX: 292,
    mapY: 236,
    baseline: {
      tempC: 33.2,
      apparentTempC: 37.9,
      humidityPct: 78,
      uvIndex: 7.8,
      conditionLabel: 'Warm & Muggy',
    },
  },
];

export const INDIAN_CITY_MAP: Record<string, IndianCityHub> = Object.fromEntries(
  INDIAN_CITY_HUBS.map((hub) => [hub.id, hub])
);

export interface LiveWeatherResponse {
  snapshot: WeatherSnapshot;
  fetchLatencyMs: number;
  isLiveApi: boolean;
}

function decodeWmoCode(code?: number): string {
  if (code === undefined || code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Hazy / Mist';
  if (code <= 67) return 'Rain Showers';
  if (code <= 77) return 'Cold / Haze';
  if (code <= 82) return 'Monsoon Showers';
  return 'Thunderstorm';
}

function formatLiveTimestamp(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const SIMULATED_CLIMATE_SHIFTS: Record<'el_nino' | 'monsoon', WeatherSnapshot> = {
  el_nino: {
    locationName: 'Stress Test: Extreme Heatwave (42°C / 18% RH)',
    lat: 26.9124,
    lon: 75.7873,
    tempC: 42.0,
    apparentTempC: 44.5,
    humidityPct: 18,
    uvIndex: 11.0,
    conditionLabel: 'Extreme Dry Heatwave',
    source: 'Simulated Extreme',
    observedAt: 'Manual Stress Test',
  },
  monsoon: {
    locationName: 'Stress Test: Peak Monsoon Surge (31°C / 88% RH)',
    lat: 19.076,
    lon: 72.8777,
    tempC: 31.0,
    apparentTempC: 37.2,
    humidityPct: 88,
    uvIndex: 4.5,
    conditionLabel: 'Heavy Monsoon Humidity',
    source: 'Simulated Extreme',
    observedAt: 'Manual Stress Test',
  },
};

/**
 * Reverse-geocodes live GPS coordinates using free, keyless OpenStreetMap Nominatim.
 */
export async function reverseGeocodeNominatim(lat: number, lon: number): Promise<string> {
  const coordFallback = `Live GPS (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat.toFixed(5)
    )}&lon=${encodeURIComponent(lon.toFixed(5))}&zoom=10`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);
    if (!res.ok) return coordFallback;
    const data = (await res.json()) as {
      address?: {
        city?: string;
        town?: string;
        village?: string;
        suburb?: string;
        state_district?: string;
        state?: string;
        country?: string;
      };
      name?: string;
    };
    const addr = data.address;
    const locality =
      addr?.city ?? addr?.town ?? addr?.suburb ?? addr?.village ?? addr?.state_district ?? data.name;
    const region = addr?.state ?? addr?.country;
    if (locality && region && locality !== region) {
      return `${locality}, ${region} (Live GPS)`;
    }
    if (locality) {
      return `${locality} (Live GPS)`;
    }
    return coordFallback;
  } catch {
    return coordFallback;
  }
}

/**
 * Fetches live temperature_2m, apparent_temperature, relative_humidity_2m, and uv_index
 * directly from Open-Meteo (https://api.open-meteo.com/v1/forecast).
 */
export async function fetchOpenMeteoWeather(
  lat: number,
  lon: number,
  locationName: string,
  baseline?: IndianCityHub['baseline']
): Promise<LiveWeatherResponse> {
  const safeLat = Math.max(-90, Math.min(90, lat));
  const safeLon = Math.max(-180, Math.min(180, lon));
  const start = performance.now();

  const fallbackSnapshot: WeatherSnapshot = {
    locationName,
    lat: safeLat,
    lon: safeLon,
    tempC: baseline?.tempC ?? 31.0,
    apparentTempC: baseline?.apparentTempC ?? 33.0,
    humidityPct: baseline?.humidityPct ?? 58,
    uvIndex: baseline?.uvIndex ?? 7.2,
    conditionLabel: baseline?.conditionLabel ?? 'Seasonal Baseline',
    source: 'Deterministic Baseline',
    observedAt: formatLiveTimestamp(),
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);

    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', safeLat.toFixed(4));
    url.searchParams.set('longitude', safeLon.toFixed(4));
    url.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,apparent_temperature,uv_index,weather_code'
    );
    url.searchParams.set('timezone', 'auto');

    const res = await fetch(url.toString(), { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      return {
        snapshot: fallbackSnapshot,
        fetchLatencyMs: Math.round(performance.now() - start),
        isLiveApi: false,
      };
    }

    const data = (await res.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        uv_index?: number;
        weather_code?: number;
        time?: string;
      };
    };

    const tempC = data.current?.temperature_2m;
    const apparentTempC = data.current?.apparent_temperature;
    const humidityPct = data.current?.relative_humidity_2m;
    const uvIndex = data.current?.uv_index;
    const weatherCode = data.current?.weather_code;

    if (typeof tempC !== 'number' || typeof humidityPct !== 'number') {
      return {
        snapshot: fallbackSnapshot,
        fetchLatencyMs: Math.round(performance.now() - start),
        isLiveApi: false,
      };
    }

    const fetchLatencyMs = Math.max(1, Math.round(performance.now() - start));

    return {
      snapshot: {
        locationName,
        lat: safeLat,
        lon: safeLon,
        tempC: Number(tempC.toFixed(1)),
        apparentTempC:
          typeof apparentTempC === 'number' && Number.isFinite(apparentTempC)
            ? Number(apparentTempC.toFixed(1))
            : Number(tempC.toFixed(1)),
        humidityPct: Math.round(humidityPct),
        uvIndex: Number(
          (typeof uvIndex === 'number' && Number.isFinite(uvIndex)
            ? uvIndex
            : fallbackSnapshot.uvIndex
          ).toFixed(1)
        ),
        conditionLabel: decodeWmoCode(weatherCode),
        source: 'Open-Meteo Live',
        observedAt: formatLiveTimestamp(),
      },
      fetchLatencyMs,
      isLiveApi: true,
    };
  } catch {
    return {
      snapshot: fallbackSnapshot,
      fetchLatencyMs: Math.round(performance.now() - start),
      isLiveApi: false,
    };
  }
}

export async function fetchCityWeather(hubId: string): Promise<LiveWeatherResponse> {
  const hub = INDIAN_CITY_MAP[hubId] ?? INDIAN_CITY_HUBS[0];
  return fetchOpenMeteoWeather(
    hub.lat,
    hub.lon,
    `${hub.city}, ${hub.state}`,
    hub.baseline
  );
}

/**
 * Searches any city/locality via OpenStreetMap Nominatim and fetches live Open-Meteo weather.
 */
export async function searchCityWeather(
  query: string
): Promise<(LiveWeatherResponse & { coords: { lat: number; lon: number } }) | { error: string }> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return { error: 'Enter at least 2 characters to search a city.' };
  }

  // Instant match against our 8 hubs before hitting Nominatim
  const localMatch = INDIAN_CITY_HUBS.find(
    (h) => h.city.toLowerCase() === trimmed.toLowerCase() || h.id === trimmed.toLowerCase()
  );
  if (localMatch) {
    const res = await fetchCityWeather(localMatch.id);
    return { ...res, coords: { lat: localMatch.lat, lon: localMatch.lon } };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      trimmed
    )}&limit=1&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return { error: 'City lookup service temporarily unavailable. Try clicking an India map pin.' };
    }

    const items = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name?: string;
      name?: string;
      address?: { city?: string; town?: string; state?: string; country?: string };
    }>;

    if (!items || items.length === 0) {
      return { error: `No location found for "${trimmed}". Try a nearby city name.` };
    }

    const top = items[0];
    const lat = Number(top.lat);
    const lon = Number(top.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return { error: `Invalid coordinates returned for "${trimmed}".` };
    }

    const cityLabel =
      top.address?.city ?? top.address?.town ?? top.name ?? trimmed;
    const regionLabel = top.address?.state ?? top.address?.country;
    const formattedName =
      regionLabel && regionLabel !== cityLabel ? `${cityLabel}, ${regionLabel}` : cityLabel;

    const weatherRes = await fetchOpenMeteoWeather(lat, lon, formattedName);
    return { ...weatherRes, coords: { lat, lon } };
  } catch {
    return { error: 'Network error searching city. Click any of the 8 India map pins instead.' };
  }
}

export function detectBrowserLocationWeather(): Promise<{
  weather: LiveWeatherResponse | null;
  coords?: { lat: number; lon: number };
  denied?: boolean;
  error?: string;
}> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        weather: null,
        denied: true,
        error: 'Browser geolocation unavailable — search your city or click an India map pin for live Open-Meteo weather.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const resolvedCityName = await reverseGeocodeNominatim(latitude, longitude);
        const result = await fetchOpenMeteoWeather(latitude, longitude, resolvedCityName);
        resolve({ weather: result, coords: { lat: latitude, lon: longitude }, denied: false });
      },
      (err) => {
        const reason =
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission declined — search your city or click any of the 8 India pins for live Open-Meteo weather.'
            : 'GPS timed out — search your city or click any of the 8 India pins for live Open-Meteo weather.';
        resolve({
          weather: null,
          denied: true,
          error: reason,
        });
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 120000 }
    );
  });
}

/**
 * Deterministic climate-to-formulation modifier derived strictly from live Open-Meteo readings.
 */
export function evaluateClimateFormulation(
  weather: WeatherSnapshot,
  cartSkuIds: string[]
): WeatherFormulationMatch {
  return evaluateWeatherMatch(weather, cartSkuIds);
}
