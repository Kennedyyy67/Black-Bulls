import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fill, useLanguage, type UiStringKey } from "../../lib/i18n";
import { useHeroText } from "./text";
import { api } from "../../lib/api";
import { Icon } from "../Icon";
import type { Service } from "../../lib/types";
import { HeroPhones } from "./HeroPhones";
import { useRecordText } from "../../lib/recordText";
import "./hero.css";

const QUICK_LINKS = [
  { key: "birth", service: "psa-birth-certificate" },
  { key: "passport", service: "dfa-passport-new" },
  { key: "business", service: "iloilo-business-permit-new" },
  { key: "nbi", service: "nbi-clearance-regular" },
] as const;

export function HeroSection() {
  const { t } = useLanguage();
  const h = useHeroText();
  const rt = useRecordText();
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
        `${service.title} ${service.shortTitle} ${service.officeLabel} ${catalog.categories[service.category]} ${rt(service.title)} ${rt(service.shortTitle)} ${t(`cat.${service.category}` as UiStringKey)}`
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

  // The list opens low in the hero, so on a laptop or a phone with its keyboard up its end is below the screen.
  // Scroll just enough to show it all, like a native dropdown, but never push the search box under the sticky header.
  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showPanel) return;
    const frame = requestAnimationFrame(() => {
      const list = resultsRef.current;
      const box = wrapRef.current;
      if (!list || !box) return;
      const visible = window.visualViewport?.height ?? window.innerHeight;
      const below = list.getBoundingClientRect().bottom + 16 - visible;
      const room = box.getBoundingClientRect().top - 96; // the sticky header's height, plus a little air
      const by = Math.min(below, room);
      if (by > 0) window.scrollBy({ top: by, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [showPanel, showingSuggestions, results.length, catalog]);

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
                placeholder={h.placeholder}
                aria-label={h.search}
                autoComplete="off"
              />
              <button type="submit" className="liquid liquid-tint" aria-label={t("hero.cta")}>
                <span className="hero-cta-text">{t("hero.cta")}</span>
                <Icon name="arrow" size={18} />
              </button>
            </form>
            {showPanel && (
              <div className="hero-search-results" role="listbox" ref={resultsRef}>
                <p className="hero-search-meta">
                  {showingSuggestions
                    ? h.common
                    : catalog
                      ? fill(h.found, { n: results.length, results: results.length === 1 ? h.result : h.results, ms: elapsedMs < 1 ? "<1" : Math.round(elapsedMs) })
                      : h.loading}
                </p>
                {(showingSuggestions ? suggestions : results).slice(0, 6).map((service) => (
                  <Link
                    key={service.id}
                    to={`/ask?service=${encodeURIComponent(service.id)}`}
                    className="hero-search-result"
                    onClick={() => setFocused(false)}
                  >
                    <strong>{rt(service.title)}</strong>
                    <span>{t(`cat.${service.category}` as UiStringKey)} · {rt(service.officeLabel)}</span>
                  </Link>
                ))}
                {!showingSuggestions && catalog && results.length === 0 && (
                  <p className="hero-search-empty">{h.noMatch}</p>
                )}
              </div>
            )}
          </div>
          <div className="hero-quick-links">
            {QUICK_LINKS.map(({ key, service }) => (
              <Link key={service} className="liquid" to={`/ask?service=${encodeURIComponent(service)}`}>
                {h[key]}
              </Link>
            ))}
          </div>
        </div>
        <HeroPhones />
      </div>
    </section>
  );
}
