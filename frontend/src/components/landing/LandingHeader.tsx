import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../Logo";
import { Icon } from "../Icon";
import { useLanguage } from "../../lib/i18n";

export function LandingHeader({ signedIn }: { signedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { t } = useLanguage();
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  return (
    <header className="landing-header">
      <div className="landing-header-inner">
        <img className="landing-header-badge" src="/images/iloilo-city-badge.webp" alt="Iloilo City" width="1170" height="418" loading="lazy" />
        <Link to="/" className="logo" aria-label="GovPath home">
          <LogoMark size={36} />
          <span className="logo-word" style={{ fontSize: 20 }}>
            GovPath
          </span>
        </Link>
        <span className="landing-header-tagline">The resident-built guide to Iloilo City services</span>
        <nav className="landing-nav" aria-label="Main">
          <a className="nav-link" href="#how">
            {t("nav.how")}
          </a>
          <a className="nav-link" href="#solution">
            {t("nav.what")}
          </a>
          <a className="nav-link" href="#services">
            {t("nav.services")}
          </a>
          {signedIn ? (
            <Link className="nav-link" to="/checklist">
              {t("nav.checklist")}
            </Link>
          ) : (
            <Link className="nav-link" to="/auth?next=%2Fask">
              {t("nav.signin")}
            </Link>
          )}
        </nav>
        <Link to="/ask" className="nav-cta landing-header-cta">
          {t("nav.ask")}
        </Link>
        <div className="landing-nav-mobile">
          <Link to="/ask" className="nav-cta">
            {t("nav.ask")}
          </Link>
          <button
            type="button"
            className="icon-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="landing-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon name={menuOpen ? "x" : "menu"} size={20} />
          </button>
        </div>
        {menuOpen && (
          <div id="landing-menu" className="landing-menu">
            <a href="#how" onClick={close}>
              {t("nav.how")}
            </a>
            <a href="#solution" onClick={close}>
              {t("nav.what")}
            </a>
            <a href="#services" onClick={close}>
              {t("nav.services")}
            </a>
            {signedIn ? (
              <Link to="/checklist" onClick={close}>
                {t("nav.checklist")}
              </Link>
            ) : (
              <Link to="/auth?next=%2Fask" onClick={close}>
                {t("nav.signin")}
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
