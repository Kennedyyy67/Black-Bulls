import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Icon } from "../Icon";
import { api } from "../../lib/api";
import type { Category } from "../../lib/types";
import { fill, useLanguage, type UiStringKey } from "../../lib/i18n";
import { useDirectoryText } from "./text";
import { useRecordText } from "../../lib/recordText";

const VALID_CATEGORIES: ReadonlyArray<Category> = ["barangay", "civil", "business", "nbi", "lto", "social"];

const AGENCY_LIST: ReadonlyArray<{ id: Category; icon: string; tint: string }> = [
  { id: "barangay", icon: "flag", tint: "tint-a" },
  { id: "civil", icon: "doc", tint: "tint-b" },
  { id: "business", icon: "cited", tint: "tint-c" },
  { id: "nbi", icon: "shield", tint: "tint-d" },
  { id: "lto", icon: "car", tint: "tint-e" },
  { id: "social", icon: "user", tint: "tint-f" },
];

export function ServiceDirectory() {
  const tx = useDirectoryText();
  const rt = useRecordText();
  const { t } = useLanguage();
  const AGENCIES = AGENCY_LIST.map((a) => ({ ...a, label: t(`cat.${a.id}` as UiStringKey) }));
  const catName = (id: Category) => t(`cat.${id}` as UiStringKey);
  const [searchParams] = useSearchParams();
  const urlCategory = searchParams.get("category");
  const { hash } = useLocation();
  const navigate = useNavigate();

  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof api.services>> | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [category, setCategory] = useState<Category | null>(null);
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Footer and header links put ?category= in the address, often while this page is already open.
  useEffect(() => {
    if (!urlCategory) return;
    setCategory(VALID_CATEGORIES.find((id) => id === urlCategory) ?? null);
    setQuery("");
    // Go to the filtered list itself, not the section heading above it. Wait a frame so this runs after
    // App's arrival scroll, and jump on arrival because a smooth scroll is cancelled while the page settles.
    const behavior = catalog ? "auto" : "instant";
    requestAnimationFrame(() => document.querySelector("#services .directory")?.scrollIntoView({ behavior }));
    // keep the #hash: App scrolls to the top when it disappears
    const rest = new URLSearchParams(searchParams);
    rest.delete("category");
    navigate({ search: rest.toString(), hash }, { replace: true });
  }, [urlCategory, searchParams, hash, navigate]);

  // on a phone the chips scroll sideways, so bring the picked one into view
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = chips.current;
    const picked = row?.querySelector('[aria-pressed="true"]');
    if (!row || !picked) return;
    const a = row.getBoundingClientRect();
    const b = picked.getBoundingClientRect();
    row.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }, [category, catalog]);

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
      `${service.title} ${service.shortTitle} ${service.officeLabel} ${catalog?.categories[service.category] ?? ""} ${rt(service.title)} ${rt(service.shortTitle)} ${catName(service.category)}`
        .toLowerCase().includes(term),
    ),
  );

  const categoryCount = catalog ? Object.keys(catalog.categories).length : AGENCY_LIST.length;

  function goToCategory(id: Category) {
    setCategory(id);
    document.getElementById("directory-results")?.scrollIntoView({ block: "nearest" });
  }

  return (
    <section id="services" className="landing-chapter services-directory" aria-labelledby="directory-heading">
      <div className="chapter-inner">
        <div className="chapter-heading">
          <h2 id="directory-heading">{tx.h1}<br />{tx.h2}</h2>
          <p>{fill(tx.lead, { what: catalog ? fill(tx.nServices, { n: services.length }) : tx.services })}</p>
        </div>

        <div className="directory-popular" role="group" aria-label={tx.popular}>
          {AGENCIES.map(({ id, icon, label, tint }) => (
            <button key={id} type="button" className={`directory-popular-tile ${tint}`} onClick={() => goToCategory(id)}>
              <span className="directory-popular-icon"><Icon name={icon} size={22} /></span>
              {label}
            </button>
          ))}
          <a className="directory-popular-all liquid" href="#directory-results" onClick={() => setCategory(null)}>
            {tx.viewAll} <Icon name="arrow" size={18} />
          </a>
        </div>

        <div className="directory">
          <div className="directory-toolbar">
            <div>
              <label htmlFor="directory-search">{tx.byCategory}</label>
              <p className="directory-toolbar-meta">
                {catalog ? fill(tx.meta, { n: services.length, c: categoryCount }) : tx.loadingDir}
              </p>
            </div>
            <div className="directory-search">
              <Icon name="search" size={20} />
              <input id="directory-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder={tx.placeholder} disabled={!catalog} />
            </div>
          </div>
          {catalog && (
            <div className="directory-filters" ref={chips} role="group" aria-label={tx.filter}>
              <button type="button" aria-pressed={category === null} aria-controls="directory-results"
                onClick={() => setCategory(null)}>
                <Icon name="layers" size={18} /> {tx.all}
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
                <p role="status">{tx.loadFailed}</p>
                <button className="btn-ghost liquid" type="button" onClick={() => { setCatalogError(false); setAttempt(attempt + 1); }}>
                  {tx.retry}
                </button>
              </div>
            ) : !catalog ? (
              <p className="directory-empty" role="status">{tx.loading}</p>
            ) : (
              <>
                <p className="directory-count" role="status">
                  {matches.length} {matches.length === 1 ? tx.service : tx.services}
                  {category && fill(tx.inCat, { cat: catName(category) })}
                </p>
                {matches.length === 0 ? (
                  <div className="directory-empty">
                    <p>{tx.noMatch}</p>
                    <button className="btn-ghost liquid" type="button" onClick={() => { setQuery(""); setCategory(null); }}>
                      {tx.clear}
                    </button>
                  </div>
                ) : AGENCIES.map(({ id }) => {
                  const group = matches.filter((service) => service.category === id);
                  if (!group.length) return null;
                  return (
                    <div className="directory-group" key={id}>
                      <h3>{catName(id)}</h3>
                      <ul>
                        {group.map((service) => (
                          <li key={service.id}>
                            <Link className="directory-entry" to={`/ask?service=${encodeURIComponent(service.id)}`}>
                              <span className="directory-entry-name">
                                <strong>{rt(service.title)}</strong>
                                <span>{rt(service.officeLabel)}</span>
                              </span>
                              <span className="directory-fee">{rt(service.headline.fee)}</span>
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
