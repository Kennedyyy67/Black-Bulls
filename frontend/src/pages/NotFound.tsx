import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { Icon } from "../components/Icon";
import { api } from "../lib/api";
import type { Service } from "../lib/types";
import { usePageText } from "../components/pageText";
import { useRecordText } from "../lib/recordText";

const POPULAR = [
  "psa-birth-certificate",
  "nbi-clearance-regular",
  "dfa-passport-new",
  "lto-non-professional-driver-license",
  "lto-vehicle-registration-renewal",
  "iloilo-business-permit-new",
];

export default function NotFound() {
  const [services, setServices] = useState<Service[]>([]);
  const p = usePageText();
  const rt = useRecordText();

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
            <span className="eyebrow">{p.lostEyebrow}</span>
            <h1>{p.lostTitle}</h1>
            <p>{p.lostLead}</p>
            <div className="cta-actions">
              <Link to="/ask" className="btn-primary">
                <Icon name="chat" size={16} /> {p.askQuestion}
              </Link>
              <Link to="/" className="btn-ghost">
                {p.goHome}
              </Link>
            </div>
          </div>
          <section className="add-card" aria-label={p.popular}>
            <div>
              <h2>{p.popular}</h2>
              <p>{p.popularLead}</p>
            </div>
            <ul className="add-list">
              {(services.length ? services : POPULAR.map(() => null)).map((s, i) =>
                s ? (
                  <li key={s.id}>
                    <Link to={`/ask?service=${encodeURIComponent(s.id)}`} className="category-link">
                      <span>{rt(s.title)}</span>
                      <span className="category-meta">{rt(s.headline.fee)}</span>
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
