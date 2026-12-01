import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { Icon } from "../components/Icon";
import { api } from "../lib/api";
import { useSession } from "../lib/session";
import type { Category, Service } from "../lib/types";

const STATS = [
  { value: "2+ trips", text: "Residents often make more than one trip just to find out what an office actually needs." },
  {
    value: "Scattered",
    text: "Requirements, fees and steps live across pages, posters and word of mouth — rarely in one place.",
  },
  { value: "No routing", text: "Finding the right office is one problem. Actually getting there is a second, unsolved one." },
];

const FEATURES = [
  {
    icon: "chat",
    title: "Ask, your way",
    text: "Plain language, Filipino, or Hiligaynon — type the question the way you'd actually ask a neighbor.",
  },
  {
    icon: "cited",
    title: "A cited answer",
    text: "Every answer names the office, the source document, and when it was last verified.",
  },
  {
    icon: "pin",
    title: "See it on the map",
    text: "Offices are pinned by default — the matched one highlights the moment you get an answer.",
  },
  {
    icon: "navigate",
    title: "Get routed there",
    text: "Point-to-point GPS directions from where you are to the right office — no second search.",
  },
];

const STEPS = [
  { title: "Ask your question", text: "No sign-up. Type what you need, in your own words." },
  { title: "Get a cited answer", text: "Requirements, fees and steps, with the matched office on the map." },
  { title: "Get routed there", text: "Tap Route for GPS directions straight to the office door." },
];

// ordered so the three masonry columns come out roughly even
const CATEGORY_ORDER: Category[] = ["barangay", "business", "nbi", "social", "lto", "civil"];
const CATEGORY_ICON: Record<Category, string> = {
  barangay: "flag",
  civil: "doc",
  nbi: "shield",
  business: "cited",
  lto: "car",
  social: "user",
};

export default function Landing() {
  const { user } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [catalog, setCatalog] = useState<{ categories: Record<string, string>; services: Service[] } | null>(null);
  const [catalogError, setCatalogError] = useState(false);

  useEffect(() => {
    api.services().then(setCatalog).catch(() => setCatalogError(true));
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  return (
    <div className="landing">
      <header className="landing-header">
        <Link to="/" className="logo" aria-label="GovPath home">
          <LogoMark size={36} />
          <span className="logo-word" style={{ fontSize: 20 }}>
            GovPath
          </span>
        </Link>
        <nav className="landing-nav" aria-label="Main">
          <a className="nav-link" href="#how">
            How it works
          </a>
          <a className="nav-link" href="#solution">
            What you get
          </a>
          <a className="nav-link" href="#services">
            Services
          </a>
          {user ? (
            <Link className="nav-link" to="/checklist">
              My checklist
            </Link>
          ) : (
            <Link className="nav-link" to="/auth?next=%2Fask">
              Sign in
            </Link>
          )}
        </nav>
        <Link to="/ask" className="nav-cta landing-header-cta">
          Ask a question
        </Link>
        <div className="landing-nav-mobile">
          <Link to="/ask" className="nav-cta">
            Ask
          </Link>
          <button
            type="button"
            className="icon-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="landing-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon name={menuOpen ? "x" : "menu"} size={20} />
          </button>
        </div>
        {menuOpen && (
          <div id="landing-menu" className="landing-menu">
            <a href="#how" onClick={close}>
              How it works
            </a>
            <a href="#solution" onClick={close}>
              What you get
            </a>
            <a href="#services" onClick={close}>
              Services
            </a>
            {user ? (
              <Link to="/checklist" onClick={close}>
                My checklist
              </Link>
            ) : (
              <Link to="/auth?next=%2Fask" onClick={close}>
                Sign in
              </Link>
            )}
          </div>
        )}
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-scene" aria-hidden="true">
            <img
              className="hero-landscape"
              src="/images/hero-route-background.webp"
              alt=""
              width="3840"
              height="2160"
              fetchPriority="high"
            />
            <div className="hero-stop hero-stop-chat">
              <img src="/images/hero-route-chat.webp" alt="" width="900" height="689" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-list-first">
              <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-list-middle">
              <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-list-last">
              <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-hall">
              <img src="/images/hero-route-hall.webp" alt="" width="900" height="628" />
              <span className="hero-stop-pin" />
            </div>
          </div>
          <div className="hero-content">
            <h1 id="hero-title">A little clarity.<br />An easier city hall trip.</h1>
            <p>
              Know what to bring, what to pay, and where to go.
              Get answers from official sources, with directions to the right office.
            </p>
            <div className="hero-actions">
              <Link className="btn-primary btn-lg" to="/ask">
                Ask your question <Icon name="arrow" size={18} />
              </Link>
              <a className="btn-ghost btn-lg" href="#how">
                See how it works
              </a>
            </div>
            <div className="hero-assurance">
              <ul aria-label="GovPath features">
                <li><Icon name="doc" size={17} /> Cited answers</li>
                <li><Icon name="map" size={17} /> Mapped offices</li>
                <li><Icon name="navigate" size={17} /> GPS directions</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="stats" aria-label="The problem">
          <div className="stats-grid">
            {STATS.map((s) => (
              <div className="stat-card" key={s.value}>
                <div className="stat-value">{s.value}</div>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="solution" className="solution">
          <div className="section-inner">
            <h2>Everything in one flow</h2>
            <div className="feature-grid">
              {FEATURES.map((f) => (
                <div className="feature" key={f.title}>
                  <div className="icon-circle">
                    <Icon name={f.icon} size={22} />
                  </div>
                  <div>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="how">
          <h2>Three steps, start to finish</h2>
          <ol className="steps-row">
            {STEPS.map((s, i) => (
              <li key={s.title} className="step-item">
                <div className="step-card">
                  <div className="step-label">STEP {i + 1}</div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
                {i < STEPS.length - 1 && (
                  <span className="step-arrow" aria-hidden="true">
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section id="services" className="services">
          <div className="section-inner">
            <div className="services-head">
              <h2>19 services, cited and mapped</h2>
              <p>
                Every record comes from the GovPath reference for Iloilo City — requirements, fees, steps and the source it
                was checked against. Tap one to ask about it.
              </p>
            </div>
            {catalogError ? (
              <div className="notice notice-warn">
                <Icon name="alert" size={16} /> The service list couldn't load. Is the GovPath API running?
              </div>
            ) : (
              <div className="category-grid">
                {CATEGORY_ORDER.map((cat) => {
                  const items = catalog?.services.filter((s) => s.category === cat) ?? [];
                  return (
                    <div className="category-card" key={cat}>
                      <div className="category-head">
                        <div className="icon-circle icon-circle-sm">
                          <Icon name={CATEGORY_ICON[cat]} size={18} />
                        </div>
                        <div>
                          <h3>{catalog?.categories[cat] ?? <span className="skeleton skeleton-text" />}</h3>
                          <span className="category-count">
                            {catalog ? `${items.length} service${items.length === 1 ? "" : "s"}` : " "}
                          </span>
                        </div>
                      </div>
                      <ul className="category-list">
                        {catalog
                          ? items.map((s) => (
                              <li key={s.id}>
                                <Link to={`/ask?service=${encodeURIComponent(s.id)}`} className="category-link">
                                  <span>{s.title}</span>
                                  <span className="category-meta">{s.headline.fee}</span>
                                </Link>
                              </li>
                            ))
                          : [0, 1, 2].map((i) => (
                              <li key={i}>
                                <span className="skeleton skeleton-row" />
                              </li>
                            ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="cta-band">
          <div className="cta-inner">
            <div>
              <h2>Ready for your next trip to the city hall?</h2>
              <p>Ask in English, Filipino, or Hiligaynon. No account needed.</p>
            </div>
            <Link className="btn-primary btn-lg btn-on-dark" to="/ask">
              Ask your question →
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        Black Bulls · Code 99: CSS Hackathon 2027 · Track: Smart Cities &amp; Civic Tech
      </footer>
    </div>
  );
}
