import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../Logo";
import { Icon } from "../Icon";

export function LandingHeader({ signedIn }: { signedIn: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const close = () => setMenuOpen(false);

  return (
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
        {signedIn ? (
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
          {signedIn ? (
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
  );
}
