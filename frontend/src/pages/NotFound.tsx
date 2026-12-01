import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { Icon } from "../components/Icon";
import { api } from "../lib/api";
import type { Service } from "../lib/types";

const POPULAR = [
  "iloilo-barangay-clearance-personal",
  "psa-birth-certificate",
  "nbi-clearance-regular",
  "iloilo-ctc-individual",
  "lto-non-professional-driver-license",
  "philhealth-membership-registration",
];

export default function NotFound() {
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    api
      .services()
      .then((d) => setServices(POPULAR.map((id) => d.services.find((s) => s.id === id)).filter((s): s is Service => !!s)))
      .catch(() => setServices([]));
  }, []);

  return (
    <div className="page">
      <AppHeader />
      <main className="page-main">
        <div className="lost-layout">
          <div className="cta-card lost-card">
            <div className="icon-circle">
              <Icon name="map" size={22} />
            </div>
            <span className="eyebrow">404 · Page not found</span>
            <h1>This page took a wrong turn</h1>
            <p>The link may be old or mistyped. Ask GovPath what you need, or jump straight to one of the services residents look up most.</p>
            <div className="cta-actions">
              <Link to="/ask" className="btn-primary">
                <Icon name="chat" size={16} /> Ask a question
              </Link>
              <Link to="/" className="btn-ghost">
                Go to the home page
              </Link>
            </div>
          </div>
          <section className="add-card" aria-label="Popular services">
            <div>
              <h2>Popular services</h2>
              <p>Requirements, fees and the office on the map — one tap away.</p>
            </div>
            <ul className="add-list">
              {(services.length ? services : POPULAR.map(() => null)).map((s, i) =>
                s ? (
                  <li key={s.id}>
                    <Link to={`/ask?service=${encodeURIComponent(s.id)}`} className="category-link">
                      <span>{s.title}</span>
                      <span className="category-meta">{s.headline.fee}</span>
                    </Link>
                  </li>
                ) : (
                  <li key={i}>
                    <span className="skeleton skeleton-row" />
                  </li>
                ),
              )}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
