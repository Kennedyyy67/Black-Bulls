import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../../lib/i18n";
import { api } from "../../lib/api";
import { Icon } from "../Icon";
import type { Service } from "../../lib/types";
import { HeroPhones } from "./HeroPhones";
import "./hero.css";

const QUICK_LINKS: ReadonlyArray<{ label: string; service: string }> = [
  { label: "Barangay Clearance", service: "iloilo-barangay-clearance-personal" },
  { label: "Birth Certificate", service: "psa-birth-certificate" },
  { label: "Business Permit", service: "iloilo-business-permit-new" },
  { label: "NBI Clearance", service: "nbi-clearance-regular" },
];

export function HeroSection() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof api.services>> | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  // The hero fills exactly one screen below the bars above it.
  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const measure = () => hero.style.setProperty("--hero-top", `${hero.getBoundingClientRect().top + window.scrollY}px`);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    api.services().then(setCatalog, () => {});
  }, []);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setFocused(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const { results, elapsedMs } = useMemo(() => {
    if (!terms.length || !catalog) return { results: [] as Service[], elapsedMs: 0 };
    const start = performance.now();
    const matches = catalog.services.filter((service) =>
      terms.every((term) =>
        `${service.title} ${service.shortTitle} ${service.officeLabel} ${catalog.categories[service.category]}`
          .toLowerCase().includes(term),
      ),
    );
    return { results: matches, elapsedMs: performance.now() - start };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, catalog]);
  const suggestions = useMemo(() => {
    if (!catalog) return [] as Service[];
    const ids = QUICK_LINKS.map((q) => q.service);
    return ids.map((id) => catalog.services.find((s) => s.id === id)).filter((s): s is Service => Boolean(s));
  }, [catalog]);
  const showPanel = focused;
  const showingSuggestions = terms.length === 0;

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    if (results.length === 1) {
      navigate(`/ask?service=${encodeURIComponent(results[0].id)}`);
      return;
    }
    const q = query.trim();
    navigate(q ? `/ask?q=${encodeURIComponent(q)}` : "/ask");
  }

  return (
    <section className="hero" aria-labelledby="hero-title" ref={heroRef}>
      <div className="hero-inner">
        <div className="hero-copy">
          <p className="hero-notice">
            <strong>{t("hero.independent")}</strong>
            <span className="hero-notice-sep" aria-hidden="true" />
            <span>{t("hero.disclaimer")}</span>
          </p>
          <h1 id="hero-title">
            {t("hero.headline")} <span className="hero-mark">{t("hero.headlineMark")}</span>.
          </h1>
          <p className="hero-lede">{t("hero.lede")}</p>
          <div className="hero-search-wrap" ref={wrapRef}>
            <form className="hero-search" role="search" onSubmit={submitSearch}>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onFocus={() => setFocused(true)}
                placeholder="Ask about a document, e.g. pila ang cedula?"
                aria-label="Search GovPath"
                autoComplete="off"
              />
              <button type="submit" className="liquid liquid-tint" aria-label={t("hero.cta")}>
                <span className="hero-cta-text">{t("hero.cta")}</span>
                <Icon name="arrow" size={18} />
              </button>
            </form>
            {showPanel && (
              <div className="hero-search-results" role="listbox">
                <p className="hero-search-meta">
                  {showingSuggestions
                    ? "Common services"
                    : catalog
                      ? `${results.length} ${results.length === 1 ? "result" : "results"} found in ${elapsedMs < 1 ? "<1" : Math.round(elapsedMs)}ms`
                      : "Loading…"}
                </p>
                {(showingSuggestions ? suggestions : results).slice(0, 6).map((service) => (
                  <Link
                    key={service.id}
                    to={`/ask?service=${encodeURIComponent(service.id)}`}
                    className="hero-search-result"
                    onClick={() => setFocused(false)}
                  >
                    <strong>{service.title}</strong>
                    <span>{catalog?.categories[service.category]} · {service.officeLabel}</span>
                  </Link>
                ))}
                {!showingSuggestions && catalog && results.length === 0 && (
                  <p className="hero-search-empty">No services match that search.</p>
                )}
              </div>
            )}
          </div>
          <div className="hero-quick-links">
            {QUICK_LINKS.map(({ label, service }) => (
              <Link key={service} className="liquid" to={`/ask?service=${encodeURIComponent(service)}`}>
                {label}
              </Link>
            ))}
          </div>
        </div>
        <HeroPhones />
      </div>
    </section>
  );
}
