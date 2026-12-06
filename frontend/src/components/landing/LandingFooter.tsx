import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../Logo";
import { Icon } from "../Icon";
import { useLanguage } from "../../lib/i18n";
import { useMediaQuery } from "../../lib/useMediaQuery";
import type { Category } from "../../lib/types";

const SERVICE_CATEGORIES: ReadonlyArray<{ id: Category; label: string }> = [
  { id: "barangay", label: "Barangay documents" },
  { id: "civil", label: "ID & civil records" },
  { id: "business", label: "Business & tax" },
  { id: "nbi", label: "NBI Clearance" },
  { id: "lto", label: "LTO & Driving" },
  { id: "social", label: "PhilHealth & SSS" },
];

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  const { t } = useLanguage();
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
            <a className="logo" href="#top" aria-label="GovPath, back to the top">
              <LogoMark />
              <span className="logo-word">GovPath</span>
            </a>
            <p>{t("footer.tagline")}</p>
            <p className="landing-footer-credit">Built by Black Bulls and the Code 99 community.</p>
            <a className="landing-footer-oss" href="https://github.com/mattnotfound11/Black-Bulls" target="_blank" rel="noreferrer">
              Open source
            </a>
          </div>
          <nav className="landing-footer-nav" aria-label="Footer">
            <div>
              <h2>Services</h2>
              <ul>
                {SERVICE_CATEGORIES.map(({ id, label }) => (
                  <li key={id}><Link to={`/?category=${encodeURIComponent(id)}#services`}>{label}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2>Explore</h2>
              <ul>
                <li><a href="#services">Service directory</a></li>
                <li><a href="#how">How it works</a></li>
                <li><a href="#solution">What you get</a></li>
              </ul>
            </div>
            <div>
              <h2>Resources</h2>
              <ul>
                <li><a href="#about">About GovPath</a></li>
                <li><Link to="/?category=barangay#services">Barangay halls</Link></li>
                <li><a href="https://github.com/mattnotfound11/Black-Bulls/issues" target="_blank" rel="noreferrer">Contact</a></li>
              </ul>
            </div>
            <div>
              <h2>Use GovPath</h2>
              <ul>
                <li><Link to="/ask">Ask a question</Link></li>
                <li><Link to="/checklist">My checklist</Link></li>
                {!signedIn && <li><Link to="/auth?next=%2Fask">Sign in</Link></li>}
              </ul>
            </div>
          </nav>
        </div>
        <div className="landing-footer-badge">
          <span className="landing-footer-badge-card">
            <img src="/images/iloilo-city-badge.webp" alt="Iloilo City" width="1170" height="418" loading="lazy" />
          </span>
          <p>GovPath is an independent, resident-built project, not an official Iloilo City Government platform.</p>
        </div>
        <div className="landing-footer-bottom">
          <p>Built by <strong>Black Bulls</strong> for Code 99: CSS Hackathon 2027 <span>· Smart Cities &amp; Civic Tech</span></p>
          <a href="#top" className="landing-footer-top">
            Back to top <Icon name="arrow" size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
