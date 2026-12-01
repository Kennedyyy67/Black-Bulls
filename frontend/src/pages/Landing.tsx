import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { Icon } from "../components/Icon";
import { LandingSections } from "../components/LandingSections";
import { useSession } from "../lib/session";

export default function Landing() {
  const { user } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  return (
    <div className="landing" id="top">
      <header className="landing-header">
        <Link to="/" className="logo" aria-label="GovPath home">
          <LogoMark size={36} />
          <span className="logo-word" style={{ fontSize: 20 }}>
            GovPath
          </span>
        </Link>
        <nav className="landing-nav" aria-label="Main">
          <a className="nav-link" href="#how">
            How it works
          </a>
          <a className="nav-link" href="#solution">
            What you get
          </a>
          <a className="nav-link" href="#services">
            Services
          </a>
          {user ? (
            <Link className="nav-link" to="/checklist">
              My checklist
            </Link>
          ) : (
            <Link className="nav-link" to="/auth?next=%2Fask">
              Sign in
            </Link>
          )}
        </nav>
        <Link to="/ask" className="nav-cta landing-header-cta">
          Ask a question
        </Link>
        <div className="landing-nav-mobile">
          <Link to="/ask" className="nav-cta">
            Ask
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
              How it works
            </a>
            <a href="#solution" onClick={close}>
              What you get
            </a>
            <a href="#services" onClick={close}>
              Services
            </a>
            {user ? (
              <Link to="/checklist" onClick={close}>
                My checklist
              </Link>
            ) : (
              <Link to="/auth?next=%2Fask" onClick={close}>
                Sign in
              </Link>
            )}
          </div>
        )}
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-scene" aria-hidden="true">
            <img
              className="hero-landscape"
              src="/images/hero-route-background.webp"
              alt=""
              width="3840"
              height="2160"
              fetchPriority="high"
            />
            <div className="hero-stop hero-stop-chat">
              <img src="/images/hero-route-chat.webp" alt="" width="900" height="689" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-list-first">
              <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-list-middle">
              <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-list-last">
              <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
              <span className="hero-stop-pin" />
            </div>
            <div className="hero-stop hero-stop-hall">
              <img src="/images/hero-route-hall.webp" alt="" width="900" height="628" />
              <span className="hero-stop-pin" />
            </div>
          </div>
          <div className="hero-content">
            <h1 id="hero-title">A little clarity.<br />An easier city hall trip.</h1>
            <p>
              Know what to bring, what to pay, and where to go.
              Get answers from official sources, with directions to the right office.
            </p>
            <div className="hero-actions">
              <Link className="btn-primary btn-lg" to="/ask">
                Ask your question <Icon name="arrow" size={18} />
              </Link>
              <a className="btn-ghost btn-lg" href="#how">
                See how it works
              </a>
            </div>
            <div className="hero-assurance">
              <ul aria-label="GovPath features">
                <li><Icon name="doc" size={17} /> Cited answers</li>
                <li><Icon name="map" size={17} /> Mapped offices</li>
                <li><Icon name="navigate" size={17} /> GPS directions</li>
              </ul>
            </div>
          </div>
        </section>

        <LandingSections />
      </main>

      <footer className="landing-footer">
        <div className="chapter-inner">
          <div className="landing-footer-main">
            <div className="landing-footer-brand">
              <a className="logo" href="#top" aria-label="GovPath, back to the top">
                <LogoMark />
                <span className="logo-word">GovPath</span>
              </a>
              <p>Find out what to bring, what it costs, and where to go for government services in Iloilo City.</p>
            </div>
            <nav className="landing-footer-nav" aria-label="Footer">
              <div>
                <h2>Explore</h2>
                <ul>
                  <li><a href="#services">Service directory</a></li>
                  <li><a href="#how">How it works</a></li>
                  <li><a href="#solution">What you get</a></li>
                </ul>
              </div>
              <div>
                <h2>Use GovPath</h2>
                <ul>
                  <li><Link to="/ask">Ask a question</Link></li>
                  <li><Link to="/checklist">My checklist</Link></li>
                  {!user && <li><Link to="/auth?next=%2Fask">Sign in</Link></li>}
                </ul>
              </div>
            </nav>
          </div>
          <div className="landing-footer-bottom">
            <p>Built by <strong>Black Bulls</strong> for Code 99: CSS Hackathon 2027 <span>· Smart Cities &amp; Civic Tech</span></p>
            <a href="#top" className="landing-footer-top">
              Back to top <Icon name="arrow" size={16} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
