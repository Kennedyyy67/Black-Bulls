import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { api } from "../lib/api";
import { useMediaQuery } from "../lib/useMediaQuery";
import type { Category } from "../lib/types";
import "../styles/landing-sections.css";

const LandingMotion = lazy(() => import("./LandingMotion"));

const FRICTION = [
  { icon: "checklist", title: "Requirements in different places", text: "Forms, fees, and steps can be scattered across pages, posters, and office counters." },
  { icon: "map", title: "An office name without a route", text: "Knowing which office handles your request is only useful if you can find it." },
  { icon: "clock", title: "Another trip for a missing document", text: "A missing requirement can mean going home, gathering paperwork, and coming back." },
];

const STEPS = [
  {
    image: "chat", title: "Ask in your own words",
    text: "Start with the task you need to finish, whether it’s getting a clearance, renewing a permit, or replacing an ID.",
  },
  {
    image: "checklist", title: "Check what you need",
    text: "Review the requirements, fees, and steps. Check the source and see which details still need confirmation.",
  },
  {
    image: "directions", title: "Head to the right office",
    text: "Open the matched office on the map. Choose a starting point and get walking or driving directions.",
  },
];

const QUESTIONS = [
  { language: "English", lang: "en", text: "What do I need for a barangay clearance?" },
  { language: "Filipino", lang: "fil", text: "Magkano ang birth certificate?" },
  { language: "Hiligaynon", lang: "hil", text: "Diin makuha ang NBI clearance?" },
];

const AGENCIES: ReadonlyArray<{ id: Category; icon: string; label: string }> = [
  { id: "barangay", icon: "flag", label: "Barangay documents" },
  { id: "civil", icon: "doc", label: "ID & civil records" },
  { id: "business", icon: "cited", label: "Business & tax" },
  { id: "nbi", icon: "shield", label: "NBI Clearance" },
  { id: "lto", icon: "car", label: "LTO & Driving" },
  { id: "social", icon: "user", label: "PhilHealth & SSS" },
];

function ProblemJeepney() {
  const image = useRef<HTMLImageElement>(null);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const canAnimate = useMediaQuery("(prefers-reduced-motion: no-preference)");

  useEffect(() => {
    if (!canAnimate || hasEnteredView || !image.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.6) setHasEnteredView(true);
    }, { threshold: 0.6 });
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [canAnimate, hasEnteredView]);

  return (
    <img
      ref={image}
      className="problem-jeepney"
      src={canAnimate && hasEnteredView ? "/images/philippine-jeepney.webp" : "/images/philippine-jeepney-still.webp"}
      alt=""
      width="486"
      height="225"
      loading="lazy"
    />
  );
}

function QuestionStrip() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="question-strip">
      <div className="question-window">
        <div className="question-track" data-paused={paused || undefined}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined}>
              {QUESTIONS.map(({ language, lang, text }) => (
                <li key={lang}>
                  <span>{language}</span>
                  <p lang={lang}>{text}</p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button className="question-toggle" type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume examples" : "Pause examples"}
      </button>
    </div>
  );
}

function ServiceDirectory() {
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof api.services>> | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [category, setCategory] = useState<Category | null>(null);
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    api.services().then(
      (data) => { if (current) setCatalog(data); },
      () => { if (current) setCatalogError(true); },
    );
    return () => { current = false; };
  }, [attempt]);

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const services = catalog?.services ?? [];
  const matches = services.filter((service) =>
    (!category || service.category === category) &&
    terms.every((term) =>
      `${service.title} ${service.shortTitle} ${service.officeLabel} ${catalog?.categories[service.category] ?? ""}`
        .toLowerCase().includes(term),
    ),
  );

  return (
    <section id="services" className="landing-chapter services-directory" aria-labelledby="directory-heading">
      <div className="chapter-inner">
        <div className="chapter-heading">
          <h2 id="directory-heading">Find the service<br />you need.</h2>
          <p>Browse {catalog ? `${services.length} services` : "services"} in the Iloilo City guide. Pick one to see what to bring, what it costs, and where to go.</p>
        </div>
        <div className="directory">
          <div className="directory-toolbar">
            <label htmlFor="directory-search">Search the directory</label>
            <div className="directory-search">
              <Icon name="search" size={20} />
              <input id="directory-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder="Try birth certificate or business permit" disabled={!catalog} />
            </div>
          </div>
          {catalog && (
            <div className="directory-filters" role="group" aria-label="Filter by agency">
              <button type="button" aria-pressed={category === null} aria-controls="directory-results"
                onClick={() => setCategory(null)}>
                <Icon name="layers" size={18} /> All services
              </button>
              {AGENCIES.map(({ id, icon, label }) => (
                <button key={id} type="button" aria-pressed={category === id} aria-controls="directory-results"
                  onClick={() => setCategory(category === id ? null : id)}>
                  <Icon name={icon} size={18} /> {label}
                </button>
              ))}
            </div>
          )}
          <div className="directory-results" id="directory-results" aria-busy={!catalog && !catalogError}>
            {catalogError ? (
              <div className="directory-empty">
                <p role="status">The service directory couldn’t load.</p>
                <button className="btn-ghost" type="button" onClick={() => { setCatalogError(false); setAttempt(attempt + 1); }}>
                  Try again
                </button>
              </div>
            ) : !catalog ? (
              <p className="directory-empty" role="status">Loading services…</p>
            ) : (
              <>
                <p className="directory-count" role="status">
                  {matches.length} {matches.length === 1 ? "service" : "services"}
                  {category && ` in ${catalog.categories[category]}`}
                </p>
                {matches.length === 0 ? (
                  <div className="directory-empty">
                    <p>No services match your search.</p>
                    <button className="btn-ghost" type="button" onClick={() => { setQuery(""); setCategory(null); }}>
                      Clear filters
                    </button>
                  </div>
                ) : AGENCIES.map(({ id }) => {
                  const group = matches.filter((service) => service.category === id);
                  if (!group.length) return null;
                  return (
                    <div className="directory-group" key={id}>
                      <h3>{catalog.categories[id]}</h3>
                      <ul>
                        {group.map((service) => (
                          <li key={service.id}>
                            <Link className="directory-entry" to={`/ask?service=${encodeURIComponent(service.id)}`}>
                              <span className="directory-entry-name">
                                <strong>{service.title}</strong>
                                <span>{service.officeLabel}</span>
                              </span>
                              <span className="directory-fee">{service.headline.fee}</span>
                              <Icon name="arrow" size={19} />
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingSections() {
  const scope = useRef<HTMLDivElement>(null);

  return (
    <>
      <div className="landing-sections" ref={scope}>
        <section className="landing-chapter problem-chapter" aria-labelledby="problem-heading">
          <div className="chapter-inner problem-layout">
            <div className="problem-main">
              <h2 id="problem-heading"><span>A simple errand.</span> <span>Too many trips.</span></h2>
              <p>It’s easy to get sent from one counter to another when the basics aren’t clear before you leave.</p>
              <div className="problem-road">
                <ProblemJeepney />
              </div>
            </div>
            <ul className="problem-list">
              {FRICTION.map(({ icon, title, text }) => (
                <li key={title}>
                  <img className="problem-icon" src={`/images/problem-${icon}.webp`} alt="" width="192" height="192" loading="lazy" />
                  <div><h3>{title}</h3><p>{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="solution" className="landing-chapter solution-chapter" aria-labelledby="solution-heading">
          <div className="chapter-inner">
            <div className="chapter-heading">
              <h2 id="solution-heading">Know before you go. <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" loading="lazy" /></h2>
              <p>Check the documents, fees, and directions before you make the trip.</p>
            </div>
            <div className="capability-grid">
              <article className="capability capability-answer">
                <span className="chapter-icon"><Icon name="doc" size={23} /></span>
                <div>
                  <h3>See what to bring</h3>
                  <p>Check the requirements, fees, and steps. See where each answer comes from and what’s still being verified.</p>
                </div>
                <ul className="capability-file" aria-hidden="true">
                  <li><Icon name="list" size={19} /> Requirements</li>
                  <li><Icon name="cited" size={19} /> Fees</li>
                  <li><Icon name="clock" size={19} /> Processing time</li>
                </ul>
              </article>
              <article className="capability capability-save">
                <span className="chapter-icon"><Icon name="bookmark" size={23} /></span>
                <div><h3>Save your checklist</h3><p>Sign in to keep track of the documents you’ve gathered.</p></div>
              </article>
              <article className="capability capability-office">
                <span className="chapter-icon"><Icon name="pin" size={23} /></span>
                <div><h3>Find the right office</h3><p>See which office handles the service and where it is on the map.</p></div>
              </article>
              <article className="capability capability-route">
                <span className="chapter-icon"><Icon name="navigate" size={23} /></span>
                <div><h3>Get directions from where you are</h3><p>Choose a starting point to see your walking or driving route.</p></div>
              </article>
            </div>
            <QuestionStrip />
          </div>
        </section>

        <section id="how" className="landing-chapter journey-chapter" aria-labelledby="journey-heading">
          <div className="chapter-inner journey-layout">
            <div className="journey-intro">
              <h2 id="journey-heading">From question<br />to counter.</h2>
              <p>Find out what to bring before you set out, then follow the route to the office.</p>
              <a className="chapter-link" href="#services">Browse the directory <Icon name="arrow" size={20} /></a>
            </div>
            <ol className="journey-list">
              {STEPS.map(({ title, text, image }) => (
                <li className="journey-stop" key={title}>
                  <div className="journey-card">
                    <div>
                      <h3>{title}</h3>
                      <p>{text}</p>
                    </div>
                    <picture>
                      <source media="(prefers-reduced-motion: reduce)" srcSet={`/images/journey-${image}-still.svg`} />
                      <img src={`/images/journey-${image}.svg`} alt="" width="156" height="156" loading="lazy" />
                    </picture>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <ServiceDirectory />

        <section className="landing-chapter closing-chapter" aria-labelledby="closing-heading">
          <div className="chapter-inner">
            <div className="closing-panel">
              <div className="closing-art" aria-hidden="true">
                <Icon name="navigate" size={100} strokeWidth={1.15} />
              </div>
              <h2 id="closing-heading">Start with a question.<br /><strong>Leave with a plan.</strong></h2>
              <p>Get the requirements and directions for your next visit to a government office in Iloilo City.</p>
              <Link className="closing-ask" to="/ask">Ask GovPath <Icon name="arrow" size={22} /></Link>
            </div>
          </div>
        </section>
      </div>
      <Suspense fallback={null}>
        <LandingMotion scope={scope} />
      </Suspense>
    </>
  );
}
