import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../Logo";
import { Icon } from "../Icon";
import { useLanguage, type UiStringKey } from "../../lib/i18n";
import { useFooterText } from "./text";
import { useMediaQuery } from "../../lib/useMediaQuery";
import type { Category } from "../../lib/types";

const SERVICE_CATEGORIES: ReadonlyArray<Category> = ["barangay", "civil", "business", "nbi", "lto", "social"];

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  const { t } = useLanguage();
  const f = useFooterText();
  const footerRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const canAnimate = useMediaQuery("(prefers-reduced-motion: no-preference)");

  useEffect(() => {
    if (!canAnimate || visible || !footerRef.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true);
    }, { threshold: 0.15 });
    observer.observe(footerRef.current);
    return () => observer.disconnect();
  }, [canAnimate, visible]);

  return (
    <footer className="landing-footer" ref={footerRef} data-visible={visible || !canAnimate || undefined}>
      <div className="landing-footer-bg" aria-hidden="true">
        <img src="/images/hero-photo-capitol.webp" alt="" width="2800" height="2100" loading="lazy" />
      </div>
      <div className="chapter-inner">
        <ul className="landing-footer-promise">
          <li><Icon name="check" size={18} /> {t("footer.promise1")}</li>
          <li><Icon name="shield" size={18} /> {t("footer.promise2")}</li>
          <li><Icon name="globe" size={18} /> {t("footer.promise3")}</li>
        </ul>
        <div className="landing-footer-main">
          <div className="landing-footer-brand">
            <a className="logo" href="#top" aria-label={f.toTop}>
              <LogoMark />
              <span className="logo-word">GovPath</span>
            </a>
            <p>{t("footer.tagline")}</p>
            <p className="landing-footer-credit">{f.credit}</p>
            <a className="landing-footer-oss" href="https://github.com/mattnotfound11/Black-Bulls" target="_blank" rel="noreferrer">
              {f.oss}
            </a>
          </div>
          <nav className="landing-footer-nav" aria-label={f.footer}>
            <div>
              <h2>{f.services}</h2>
              <ul>
                {SERVICE_CATEGORIES.map((id) => (
                  <li key={id}><Link to={`/?category=${encodeURIComponent(id)}#services`}>{t(`cat.${id}` as UiStringKey)}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2>{f.explore}</h2>
              <ul>
                <li><a href="#services">{f.directory}</a></li>
                <li><a href="#how">{f.how}</a></li>
                <li><a href="#solution">{f.what}</a></li>
              </ul>
            </div>
            <div>
              <h2>{f.resources}</h2>
              <ul>
                <li><a href="#about">{f.about}</a></li>
                <li><Link to="/?category=barangay#services">{f.halls}</Link></li>
                <li><a href="https://github.com/mattnotfound11/Black-Bulls/issues" target="_blank" rel="noreferrer">{f.contact}</a></li>
              </ul>
            </div>
            <div>
              <h2>{f.use}</h2>
              <ul>
                <li><Link to="/ask">{f.ask}</Link></li>
                {signedIn && <li><Link to="/checklist">{f.checklist}</Link></li>}
                {!signedIn && <li><Link to="/auth?next=%2Fask">{f.signIn}</Link></li>}
              </ul>
            </div>
          </nav>
        </div>
        <div className="landing-footer-badge">
          <span className="landing-footer-badge-card">
            <img src="/images/iloilo-city-badge.webp" alt="Iloilo City" width="1170" height="418" loading="lazy" />
          </span>
          <p>{f.independent}</p>
        </div>
        <div className="landing-footer-bottom">
          <p>{f.builtBy} <strong>Black Bulls</strong> {f.builtFor} <span>· Smart Cities &amp; Civic Tech</span></p>
          <a href="#top" className="landing-footer-top">
            {f.back} <Icon name="arrow" size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
