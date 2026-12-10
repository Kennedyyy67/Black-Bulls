import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { api } from "../../lib/api";
import { fill, useLanguage } from "../../lib/i18n";
import { useAboutText } from "./text";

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
  const a = useAboutText();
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
    { value: String(counts.services), label: a.s1, text: a.s1t },
    { value: String(counts.halls), label: a.s2, text: fill(a.s2t, { n: counts.districts }) },
    { value: "3", label: a.s3, text: a.s3t },
    { value: "₱0", label: a.s4, text: a.s4t },
  ];

  return (
    <section id="about" className="about-chapter" aria-labelledby="about-heading">
      <div className="about-band">
        <div className="chapter-inner">
          <h2 id="about-heading">{a.heading}</h2>
          <p>{a.lead}</p>
          <span className="about-badge">
            <Icon name="info" size={16} /> {a.badge}
          </span>
        </div>
      </div>

      <div className="chapter-inner">
        <ul className="about-stats">
          {stats.map((s) => (
            <li key={s.value + s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>

        <div className="about-what">
          <div className="about-what-head">
            <h3>{a.what}</h3>
            <span>{a.whatSub}</span>
          </div>
          <div className="about-prose">
            <div>
              <p className="about-lede">{a.p1}</p>
              <p>{a.p2}</p>
            </div>
            <div>
              <p>{a.p3}</p>
              <p>{a.p4}</p>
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
            {a.cta} <Icon name="arrow" size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
