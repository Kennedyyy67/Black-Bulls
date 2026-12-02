import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Icon } from "../Icon";
import { useLanguage } from "../../lib/i18n";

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

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/ask?q=${encodeURIComponent(q)}` : "/ask");
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-photo-bg" aria-hidden="true">
        <img
          src="/images/hero-photo-transporthub.webp"
          alt=""
          width="2600"
          height="1464"
          fetchPriority="high"
        />
      </div>
      <p className="hero-photo-credit">Photo: Festive Walk Transport Hub, Megaworld Iloilo (Cüeväs Jöseph)</p>
      <div className="hero-inner">
        <div className="hero-copy">
          <h1 id="hero-title">{t("hero.title1")} {t("hero.title2")}</h1>
          <p>{t("hero.subtitle")}</p>
          <form className="hero-search" role="search" onSubmit={submitSearch}>
            <Icon name="search" size={18} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for services, documents…"
              aria-label="Search GovPath"
            />
            <button type="submit">{t("hero.cta")}</button>
          </form>
          <div className="hero-quick-links">
            {QUICK_LINKS.map(({ label, service }) => (
              <Link key={service} to={`/ask?service=${encodeURIComponent(service)}`}>
                {label}
              </Link>
            ))}
          </div>
          <dl className="hero-stats" aria-label="GovPath at a glance">
            <div><dt>19</dt><dd>{t("hero.stats1")}</dd></div>
            <div><dt>180</dt><dd>{t("hero.stats2")}</dd></div>
            <div><dt>3</dt><dd>{t("hero.stats3")}</dd></div>
            <div><dt>7</dt><dd>{t("hero.stats4")}</dd></div>
          </dl>
        </div>
        <div className="hero-popular">
          <h2>Browse the directory</h2>
          <p>See every Iloilo City service, grouped by agency, with real fees and requirements.</p>
          <a className="hero-popular-all" href="#services">
            View all services <Icon name="arrow" size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}
