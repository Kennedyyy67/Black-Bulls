import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { useLanguage } from "../../lib/i18n";
import { useHeroText } from "./text";

export function ClosingSection() {
  const { t } = useLanguage();
  const h = useHeroText();
  return (
    <section className="landing-chapter closing-chapter" aria-labelledby="closing-heading">
      <div className="chapter-inner">
        <div className="closing-panel">
          <div className="closing-art" aria-hidden="true">
            <Icon name="pin" size={100} strokeWidth={1.15} />
          </div>
          <h2 id="closing-heading">{t("closing.heading1")}<br /><strong>{t("closing.heading2")}</strong></h2>
          <p>{t("closing.text")}</p>
          <Link className="closing-ask" to="/ask">{t("closing.cta")} <Icon name="arrow" size={22} /></Link>
          <ul className="closing-trust" aria-label={h.trust}>
            <li><Icon name="check" size={18} /> {t("closing.trust1")}</li>
            <li><Icon name="shield" size={18} /> {t("closing.trust2")}</li>
            <li><Icon name="globe" size={18} /> {t("closing.trust3")}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
