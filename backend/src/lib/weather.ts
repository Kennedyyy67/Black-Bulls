/**
 * Current conditions for Iloilo City via Open-Meteo (no API key required).
 * If the upstream call fails we report unavailable rather than guessing at numbers —
 * consistent with GovPath's "never guessed" rule for every other piece of data.
 */
export interface WeatherResult {
  available: true;
  temperatureC: number;
  heatIndexC: number;
  humidityPct: number;
  weatherCode: number;
  observedAt: string;
}
export interface WeatherUnavailable {
  available: false;
}

const ILOILO_LAT = 10.7202;
const ILOILO_LNG = 122.5621;
const WEATHER_BASE = process.env.WEATHER_BASE ?? "https://api.open-meteo.com";
const TTL_MS = 10 * 60 * 1000;

let cached: { at: number; value: WeatherResult | WeatherUnavailable } | null = null;

export async function currentWeather(): Promise<WeatherResult | WeatherUnavailable> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.value;

  const url =
    `${WEATHER_BASE}/v1/forecast?latitude=${ILOILO_LAT}&longitude=${ILOILO_LNG}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code&timezone=Asia%2FManila`;

  let value: WeatherResult | WeatherUnavailable;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const data = (await res.json()) as {
      current?: {
        time: string;
        temperature_2m: number;
        apparent_temperature: number;
        relative_humidity_2m: number;
        weather_code: number;
      };
    };
    if (!data.current) throw new Error("No current block in response");
    value = {
      available: true,
      temperatureC: Math.round(data.current.temperature_2m),
      heatIndexC: Math.round(data.current.apparent_temperature),
      humidityPct: Math.round(data.current.relative_humidity_2m),
      weatherCode: data.current.weather_code,
      observedAt: data.current.time,
    };
  } catch {
    value = { available: false };
  }

  cached = { at: Date.now(), value };
  return value;
}
