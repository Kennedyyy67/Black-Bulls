import { Icon } from "../Icon";
import { useLanguage } from "../../lib/i18n";

const PRINCIPLES: ReadonlyArray<{ icon: string; titleKey: "trust.1.title" | "trust.2.title" | "trust.3.title"; textKey: "trust.1.text" | "trust.2.text" | "trust.3.text" }> = [
  { icon: "shield", titleKey: "trust.1.title", textKey: "trust.1.text" },
  { icon: "cited", titleKey: "trust.2.title", textKey: "trust.2.text" },
  { icon: "clock", titleKey: "trust.3.title", textKey: "trust.3.text" },
];

export function TrustSection() {
  const { t } = useLanguage();
  return (
    <section id="about" className="landing-chapter trust-chapter" aria-labelledby="trust-heading">
      <div className="chapter-inner">
        <div className="chapter-heading">
          <h2 id="trust-heading">{t("trust.heading1")}<br />{t("trust.heading2")}</h2>
          <p>{t("trust.intro")}</p>
        </div>
        <div className="trust-grid">
          {PRINCIPLES.map(({ icon, titleKey, textKey }) => (
            <article className="trust-card" key={titleKey}>
              <span className="chapter-icon"><Icon name={icon} size={23} /></span>
              <div>
                <h3>{t(titleKey)}</h3>
                <p>{t(textKey)}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
