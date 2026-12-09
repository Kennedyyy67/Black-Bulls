import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { api } from "../../lib/api";
import { useLanguage } from "../../lib/i18n";

const PRINCIPLES: ReadonlyArray<{ icon: string; titleKey: "trust.1.title" | "trust.2.title" | "trust.3.title"; textKey: "trust.1.text" | "trust.2.text" | "trust.3.text" }> = [
  { icon: "shield", titleKey: "trust.1.title", textKey: "trust.1.text" },
  { icon: "cited", titleKey: "trust.2.title", textKey: "trust.2.text" },
  { icon: "clock", titleKey: "trust.3.title", textKey: "trust.3.text" },
];

/** counts at the time of writing; replaced by the live numbers once the API answers */
const FALLBACK = { services: 19, halls: 180, districts: 7 };

/**
 * About GovPath: an indigo title band, a row of facts drawn from GovPath's own data,
 * then what GovPath is in two columns, and how it keeps answers accurate.
 */
export function AboutSection() {
  const { t } = useLanguage();
  const [counts, setCounts] = useState(FALLBACK);

  useEffect(() => {
    let live = true;
    Promise.all([api.services(), api.offices()])
      .then(([s, o]) => {
        if (!live) return;
        setCounts({
          services: s.services.length,
          halls: o.offices.filter((x) => x.kind === "barangay").length,
          districts: o.districts.length,
        });
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const stats = [
    { value: String(counts.services), label: "Services covered", text: "Barangay papers, civil registry, business, NBI, LTO, PhilHealth and SSS." },
    { value: String(counts.halls), label: "Barangay halls", text: `Every barangay in Iloilo City's ${counts.districts} districts, on one map.` },
    { value: "3", label: "Languages", text: "Ask in English, Filipino or Hiligaynon." },
    { value: "₱0", label: "To use", text: "No account needed to ask, see the map or get directions." },
  ];

  return (
    <section id="about" className="about-chapter" aria-labelledby="about-heading">
      <div className="about-band">
        <div className="chapter-inner">
          <h2 id="about-heading">About GovPath</h2>
          <p>
            An independent, resident-built guide to Iloilo City government services: what to bring, what it costs, and how
            to get to the right office.
          </p>
          <span className="about-badge">
            <Icon name="info" size={16} /> Not an official government website
          </span>
        </div>
      </div>

      <div className="chapter-inner">
        <ul className="about-stats">
          {stats.map((s) => (
            <li key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>

        <div className="about-what">
          <div className="about-what-head">
            <h3>What is GovPath</h3>
            <span>Purpose · Sources · Independence</span>
          </div>
          <div className="about-prose">
            <div>
              <p className="about-lede">
                GovPath is a free guide to the paperwork of daily life in Iloilo City. Ask a question in your own words, and it
                answers with what to bring, the fee, how long it takes and which office to go to. Then it shows the office on a
                map and routes you there by car, on foot or by jeepney.
              </p>
              <p>
                It was made by Iloilo residents to cut down wasted trips: the second visit because one document was missing, or
                the long wait in the wrong line.
              </p>
            </div>
            <div>
              <p>
                Answers come from the Iloilo City service reference and the agencies' own published requirements. GovPath
                repeats what they say and does not guess. If it can't find something, it says so.
              </p>
              <p>
                GovPath is not run by, or connected to, the City Government of Iloilo or any national agency. Fees and
                requirements can change, so check with the office before you go.
              </p>
            </div>
          </div>
        </div>

        <div className="about-accuracy">
          <h3>{t("trust.heading1")} {t("trust.heading2")}</h3>
          <p className="about-accuracy-lead">{t("trust.intro")}</p>
          <ul className="about-principles">
            {PRINCIPLES.map(({ icon, titleKey, textKey }) => (
              <li key={titleKey}>
                <span className="about-principle-icon" aria-hidden="true">
                  <Icon name={icon} size={20} />
                </span>
                <h4>{t(titleKey)}</h4>
                <p>{t(textKey)}</p>
              </li>
            ))}
          </ul>
          <Link to="/ask" className="about-cta">
            Ask your first question <Icon name="arrow" size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
