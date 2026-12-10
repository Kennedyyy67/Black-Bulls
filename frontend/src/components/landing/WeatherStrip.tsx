import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icon";
import { api } from "../../lib/api";
import { fill, useLanguage } from "../../lib/i18n";
import { useHeroText } from "./text";
import { useMediaQuery } from "../../lib/useMediaQuery";

function CountUp({ to }: { to: number }) {
  const canAnimate = useMediaQuery("(prefers-reduced-motion: no-preference)");
  const [value, setValue] = useState(canAnimate ? 0 : to);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!canAnimate || started.current || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || started.current) return;
      started.current = true;
      const duration = 900;
      const start = performance.now();
      function tick(now: number) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - (1 - progress) ** 3;
        setValue(Math.round(eased * to));
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [canAnimate, to]);

  return <span ref={ref}>{value}</span>;
}

export function WeatherStrip() {
  const { t } = useLanguage();
  const h = useHeroText();
  const [weather, setWeather] = useState<Awaited<ReturnType<typeof api.weather>> | null>(null);

  useEffect(() => {
    let current = true;
    api.weather().then((data) => { if (current) setWeather(data); }, () => {});
    return () => { current = false; };
  }, []);

  return (
    <div className="weather-strip">
      <div className="chapter-inner weather-strip-inner">
        {weather?.available && (
          <div className="weather-strip-info">
            <span className="weather-strip-badge">
              <Icon name="target" size={16} />
              {weather.temperatureC}°C <em>({fill(h.feels, { t: weather.heatIndexC })})</em>
            </span>
            <span className="weather-strip-meta">{fill(h.weather, { h: weather.humidityPct })}</span>
          </div>
        )}
        <dl className="hero-stats weather-strip-stats" aria-label={h.glance}>
          <div><dt style={{ color: "var(--iloilo-sunset)" }}><CountUp to={15} /></dt><dd>{t("hero.stats1")}</dd></div>
          <div><dt style={{ color: "var(--iloilo-sky)" }}><CountUp to={180} /></dt><dd>{t("hero.stats2")}</dd></div>
          <div><dt style={{ color: "var(--iloilo-green)" }}><CountUp to={3} /></dt><dd>{t("hero.stats3")}</dd></div>
          <div><dt style={{ color: "var(--iloilo-gold)" }}><CountUp to={7} /></dt><dd>{t("hero.stats4")}</dd></div>
        </dl>
        <p className="weather-strip-coverage">{t("weather.coverage")}</p>
      </div>
    </div>
  );
}
