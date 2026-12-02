import { useEffect, useState } from "react";
import { Icon } from "../Icon";
import { api } from "../../lib/api";

export function WeatherStrip() {
  const [weather, setWeather] = useState<Awaited<ReturnType<typeof api.weather>> | null>(null);

  useEffect(() => {
    let current = true;
    api.weather().then((data) => { if (current) setWeather(data); }, () => {});
    return () => { current = false; };
  }, []);

  if (!weather?.available) return null;

  return (
    <div className="weather-strip">
      <div className="chapter-inner weather-strip-inner">
        <span className="weather-strip-badge">
          <Icon name="target" size={16} />
          {weather.temperatureC}°C <em>(feels {weather.heatIndexC}°C)</em>
        </span>
        <span className="weather-strip-meta">Iloilo City weather · humidity {weather.humidityPct}%</span>
      </div>
    </div>
  );
}
