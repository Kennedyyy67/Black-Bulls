import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { api } from "../../lib/api";
import type { Category } from "../../lib/types";

const AGENCIES: ReadonlyArray<{ id: Category; icon: string; label: string }> = [
  { id: "barangay", icon: "flag", label: "Barangay documents" },
  { id: "civil", icon: "doc", label: "ID & civil records" },
  { id: "business", icon: "cited", label: "Business & tax" },
  { id: "nbi", icon: "shield", label: "NBI Clearance" },
  { id: "lto", icon: "car", label: "LTO & Driving" },
  { id: "social", icon: "user", label: "PhilHealth & SSS" },
];

export function ServiceDirectory() {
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
