import { useLanguage } from "../../lib/i18n";

export function BetaBar() {
  const { t } = useLanguage();
  return (
    <div className="beta-bar">
      <span className="beta-bar-tag">BETA</span>
      <p>{t("beta.message")}</p>
      <a
        className="beta-bar-link"
        href="https://github.com/mattnotfound11/Black-Bulls"
        target="_blank"
        rel="noreferrer"
      >
        {t("beta.link")}
      </a>
    </div>
  );
}
