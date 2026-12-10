import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LogoMark } from "./Logo";
import { Icon } from "./Icon";
import { useSession } from "../lib/session";
import type { ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import { fill } from "../lib/i18n";
import { usePageText } from "./pageText";

/** Top bar for the app pages (checklist, admin, 404), styled like the Ask page's bar. */
export function AppHeader() {
  const { user, checklist, logout, ready } = useSession();
  const toast = useToast();
  const p = usePageText();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btnRef.current?.focus();
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  const next = encodeURIComponent(pathname + search);
  const initial = user?.email.trim().charAt(0).toUpperCase() ?? "";
  const navClass = ({ isActive }: { isActive: boolean }) => `gp-bar-link ${isActive ? "is-on" : ""}`;

  return (
    <header className="gp-bar">
      <Link to="/" className="gp-bar-brand" aria-label={p.home}>
        <LogoMark size={32} />
        <span>GovPath</span>
      </Link>
      <span className="gp-bar-sp" />

      {!ready ? null : user ? (
        <>
          <nav className="gp-bar-nav" aria-label={p.app}>
            <NavLink to="/ask" className={navClass}>
              <Icon name="chat" size={16} />
              <span>{p.ask}</span>
            </NavLink>
            <NavLink to="/checklist" className={navClass}>
              <Icon name="list" size={16} />
              <span>{p.checklist}</span>
              {checklist.length > 0 && <span className="gp-bar-count">{checklist.length}</span>}
            </NavLink>
            {user.role === "admin" && (
              <NavLink to="/admin" className={navClass}>
                <Icon name="shield" size={16} />
                <span>{p.officeData}</span>
              </NavLink>
            )}
          </nav>

          <div className="gp-account" ref={menuRef}>
            <button
              ref={btnRef}
              type="button"
              className="gp-account-btn"
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label={fill(p.account, { email: user.email })}
              onClick={() => setOpen((o) => !o)}
            >
              <span className="gp-avatar" aria-hidden="true">
                {initial}
              </span>
              <Icon name="chevron-down" size={16} />
            </button>
            {open && (
              <div className="gp-menu" role="menu">
                <div className="gp-menu-head">
                  <span className="gp-avatar gp-avatar-lg" aria-hidden="true">
                    {initial}
                  </span>
                  <span>
                    <small>{p.signedInAs}</small>
                    <strong>{user.email}</strong>
                    {user.role === "admin" && <em>{p.admin}</em>}
                  </span>
                </div>
                {/* on phones the bar keeps only the avatar, so the pages live here */}
                <Link role="menuitem" to="/ask" className="gp-menu-item gp-menu-phone">
                  <Icon name="chat" size={17} /> {p.askQuestion}
                </Link>
                <Link role="menuitem" to="/checklist" className="gp-menu-item gp-menu-phone">
                  <Icon name="list" size={17} /> {p.savedChecklists}
                  {checklist.length > 0 && <span className="gp-bar-count">{checklist.length}</span>}
                </Link>
                {user.role === "admin" && (
                  <Link role="menuitem" to="/admin" className="gp-menu-item gp-menu-phone">
                    <Icon name="shield" size={17} /> {p.officeData}
                  </Link>
                )}
                <button
                  role="menuitem"
                  type="button"
                  className="gp-menu-item"
                  onClick={async () => {
                    try {
                      await logout();
                    } catch (err) {
                      toast((err as ApiError).message, "error");
                      return;
                    }
                    toast(p.signedOut, "info");
                    navigate("/ask");
                  }}
                >
                  <Icon name="logout" size={17} /> {p.signOut}
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <NavLink to="/ask" className={navClass} aria-label={p.askQuestion}>
            <Icon name="chat" size={16} />
            <span>{p.ask}</span>
          </NavLink>
          <Link to={`/auth?next=${next}`} className="gp-bar-signin">
            {p.signIn}
          </Link>
        </>
      )}
    </header>
  );
}
