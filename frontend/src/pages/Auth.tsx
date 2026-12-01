import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { Icon, Spinner } from "../components/Icon";
import { api, ApiError } from "../lib/api";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";

type Tab = "signup" | "login";

/** only allow same-site relative redirects */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/ask";
  return raw;
}

export default function Auth() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, ready, login, signup, setChecklist } = useSession();
  const [tab, setTab] = useState<Tab>(params.get("tab") === "login" ? "login" : "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [saveTitle, setSaveTitle] = useState<string | null>(null);

  const next = safeNext(params.get("next"));
  const saveId = params.get("save");
  const barangayId = params.get("barangay");

  useEffect(() => {
    if (!saveId) return;
    api
      .service(saveId)
      .then(({ service }) => setSaveTitle(service.title))
      .catch(() => setSaveTitle(null));
  }, [saveId]);

  // already signed in → nothing to do here
  useEffect(() => {
    if (ready && user && !busy) navigate(next, { replace: true });
  }, [ready, user, busy, navigate, next]);

  const switchTab = (t: Tab) => {
    setTab(t);
    setError(null);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setError({ text: "Enter a valid email address.", field: "email" });
      return;
    }
    if (tab === "signup" && password.length < 8) {
      setError({ text: "Use at least 8 characters for your password.", field: "password" });
      return;
    }
    if (!password) {
      setError({ text: "Enter your password.", field: "password" });
      return;
    }
    setBusy(true);
    try {
      const u = tab === "signup" ? await signup(email, password) : await login(email, password);
      if (saveId) {
        const { items } = await api.saveToChecklist(saveId, barangayId);
        setChecklist(items);
        toast(`Saved to your checklist${saveTitle ? `: ${saveTitle}` : ""}.`, "ok");
      } else {
        toast(tab === "signup" ? "Account created. Your checklist will follow you across visits." : `Welcome back, ${u.email}.`, "ok");
      }
      navigate(next, { replace: true });
    } catch (err) {
      const e2 = err as ApiError;
      setError({ text: e2.message, field: e2.field });
      setBusy(false);
    }
  }

  const submitLabel = tab === "signup" ? "Create account" : "Log in";

  return (
    <div className="auth-page">
      <header className="auth-header">
        <Link to="/" className="back-link">
          ← Back to GovPath
        </Link>
      </header>

      <div className="auth-stage">
        <aside className="auth-aside" aria-label="What an account adds">
          <span className="eyebrow">Optional account</span>
          <h2>Everything works without signing in.</h2>
          <p className="auth-aside-lead">An account only adds two things, so your next trip to the city hall picks up where you left off.</p>

          <ul className="auth-benefits">
            <li>
              <span className="icon-circle icon-circle-sm">
                <Icon name="list" size={18} />
              </span>
              <span>
                <strong>A saved checklist</strong>
                Tick off each document as you gather it — it's still there on your next visit, on any device.
              </span>
            </li>
            <li>
              <span className="icon-circle icon-circle-sm">
                <Icon name="shield" size={18} />
              </span>
              <span>
                <strong>Admin access for office staff</strong>
                Keep addresses, map pins and verification dates current for every resident.
              </span>
            </li>
          </ul>

          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-head">
              <span>PSA Birth Certificate</span>
              <span className="cited">Cited</span>
            </div>
            <div className="progress">
              <div className="progress-bar">
                <span style={{ width: "67%" }} />
              </div>
              <span className="progress-text">2 of 3 ready</span>
            </div>
            <ul>
              <li className="is-done">
                <span className="checkbox">
                  <Icon name="check" size={12} strokeWidth={3} />
                </span>
                Request details for the civil-registry record
              </li>
              <li className="is-done">
                <span className="checkbox">
                  <Icon name="check" size={12} strokeWidth={3} />
                </span>
                Valid ID or authorization
              </li>
              <li>
                <span className="checkbox" />
                Barangay certification for first-time jobseeker
              </li>
            </ul>
          </div>

          <div className="auth-free">
            <span>Always free, no account:</span>
            <span className="tag tag-muted">Cited answers</span>
            <span className="tag tag-muted">Office map</span>
            <span className="tag tag-muted">GPS routing</span>
            <span className="tag tag-muted">English · Filipino · Hiligaynon</span>
          </div>
        </aside>

        <div className="auth-card">
          <div className="auth-intro">
            <LogoMark size={40} />
            <div>
              <h1>Save your progress</h1>
              <p>Optional — GovPath answers questions, shows the map, and routes you without an account.</p>
            </div>
          </div>

          {saveId && (
            <div className="notice notice-accent">
              <Icon name="bookmark" size={16} />
              <span>
                {tab === "signup" ? "Create an account" : "Log in"} to save
                {saveTitle ? <strong> {saveTitle}</strong> : " this service"} to your checklist.
              </span>
            </div>
          )}

          <div className="tabs" role="tablist" aria-label="Account">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signup"}
              className={`tab ${tab === "signup" ? "tab-active" : ""}`}
              onClick={() => switchTab("signup")}
            >
              Sign up
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "login"}
              className={`tab ${tab === "login" ? "tab-active" : ""}`}
              onClick={() => switchTab("login")}
            >
              Log in
            </button>
          </div>

          <form className="auth-form" onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="juan.delacruz@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={error?.field === "email"}
                aria-describedby={error?.field === "email" ? "auth-error" : undefined}
              />
            </div>
            <div className="field">
              <label htmlFor="auth-pass">Password</label>
              <div className="input-affix">
                <input
                  id="auth-pass"
                  type={showPw ? "text" : "password"}
                  autoComplete={tab === "signup" ? "new-password" : "current-password"}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={error?.field === "password"}
                  aria-describedby={error?.field === "password" ? "auth-error" : undefined}
                />
                <button type="button" className="affix-btn" onClick={() => setShowPw((s) => !s)}>
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
            </div>
            {error && (
              <div id="auth-error" className="form-error" role="alert">
                <Icon name="alert" size={15} />
                {error.text}
              </div>
            )}
            <button type="submit" className="btn-primary btn-block" disabled={busy}>
              {busy ? <Spinner /> : null}
              {busy ? (tab === "signup" ? "Creating account…" : "Logging in…") : submitLabel}
            </button>
          </form>

          <div className="divider">
            <span />
            or
            <span />
          </div>

          <Link to={next === "/checklist" || next === "/admin" ? "/ask" : next} className="btn-outline btn-block">
            Continue without an account →
          </Link>
          <p className="auth-fineprint">
            Full Q&amp;A, office map and GPS routing work the same either way. An account only adds a saved checklist across
            visits and admin access to office data.
          </p>
        </div>
      </div>
    </div>
  );
}
