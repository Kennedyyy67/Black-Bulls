import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "./Logo";
import { Icon } from "./Icon";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";

/** Header for the app screens (dashboard, checklist, admin) — matches the dashboard mockup. */
export function AppHeader() {
  const { user, checklist, logout, ready } = useSession();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  const next = encodeURIComponent(pathname + search);

  return (
    <header className="app-header">
      <Logo size={32} />
      <div className="app-header-right">
        {!ready ? null : user ? (
          <>
            <nav className="app-nav" aria-label="Account">
              <NavLink to="/ask" className="app-nav-link">
                <Icon name="chat" size={16} />
                <span>Ask</span>
              </NavLink>
              <NavLink to="/checklist" className="app-nav-link">
                <Icon name="list" size={16} />
                <span>Checklist</span>
                {checklist.length > 0 && <span className="count">{checklist.length}</span>}
              </NavLink>
              {user.role === "admin" && (
                <NavLink to="/admin" className="app-nav-link">
                  <Icon name="shield" size={16} />
                  <span>Office data</span>
                </NavLink>
              )}
            </nav>
            <div className="account" ref={menuRef}>
              <button
                type="button"
                className="pill pill-ok account-btn"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
              >
                <span className="account-dot" aria-hidden="true" />
                <span className="account-email">{user.email}</span>
                <Icon name="chevron-down" size={14} />
              </button>
              {open && (
                <div className="menu" role="menu">
                  <div className="menu-head">
                    <div className="menu-label">Signed in as</div>
                    <div className="menu-email">{user.email}</div>
                    {user.role === "admin" && <span className="tag tag-accent">Admin</span>}
                  </div>
                  <Link role="menuitem" to="/ask" className="menu-item menu-mobile-only">
                    <Icon name="chat" size={16} /> Ask a question
                  </Link>
                  <Link role="menuitem" to="/checklist" className="menu-item menu-mobile-only">
                    <Icon name="list" size={16} /> My checklist
                  </Link>
                  {user.role === "admin" && (
                    <Link role="menuitem" to="/admin" className="menu-item menu-mobile-only">
                      <Icon name="shield" size={16} /> Office data
                    </Link>
                  )}
                  <button
                    role="menuitem"
                    type="button"
                    className="menu-item"
                    onClick={async () => {
                      await logout();
                      toast("You're signed out. GovPath still works without an account.", "info");
                      navigate("/ask");
                    }}
                  >
                    <Icon name="logout" size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="pill pill-accent anon-pill">Browsing anonymously</div>
            <Link to={`/auth?next=${next}`} className="btn btn-ghost btn-sm">
              Sign in
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
