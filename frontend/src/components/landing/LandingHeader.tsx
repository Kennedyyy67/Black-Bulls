import { Link } from "react-router-dom";
import { LogoMark } from "../Logo";
import { useLanguage } from "../../lib/i18n";
import { useHeroText } from "./text";

export function LandingHeader({ signedIn }: { signedIn: boolean }) {
  const { t } = useLanguage();
  const h = useHeroText();

  return (
    <header className="landing-header">
      <div className="landing-header-inner">
        <img className="landing-header-badge" src="/images/iloilo-city-badge.webp" alt="Iloilo City" width="1170" height="418" loading="lazy" />
        <Link to="/" className="logo" aria-label={h.home}>
          <LogoMark size={40} />
          <span className="logo-word">
            GovPath
          </span>
        </Link>
        <span className="landing-header-tagline">{h.tagline}</span>
        <div className="landing-header-actions">
          {signedIn ? (
            <Link to="/checklist" className="nav-link">
              {t("nav.checklist")}
            </Link>
          ) : (
            <Link to="/auth?next=%2Fask" className="nav-link">
              {t("nav.signin")}
            </Link>
          )}
          <Link to="/ask" className="nav-cta landing-header-cta liquid liquid-tint">
            {t("nav.ask")}
          </Link>
        </div>
      </div>
    </header>
  );
}
