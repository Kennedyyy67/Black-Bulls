import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Icon, Spinner } from "../Icon";
import { ApiError } from "../../lib/api";
import { useSession } from "../../lib/session";

export type SignInMode = "signup" | "login";

interface Props {
  initialMode: SignInMode;
  /** button text per mode, e.g. "Create account and save" */
  submitLabel?: Partial<Record<SignInMode, string>>;
  /** heading per mode; the sheet and the page word it differently */
  title: Record<SignInMode, string>;
  lead?: Partial<Record<SignInMode, string>>;
  /** runs after the account is made or the log-in works; may throw to show an error */
  onSuccess: (mode: SignInMode, email: string) => Promise<void> | void;
  /** move focus to the email field when shown */
  autoFocus?: boolean;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PW = 8;

/**
 * The one sign-in form, used by the /auth page and by the sheet that opens on Save.
 * Large fields, labels that stay visible, plain errors under the field they belong to.
 */
export function SignInForm({ initialMode, submitLabel, title, lead, onSuccess, autoFocus }: Props) {
  const { login, signup } = useSession();
  const [mode, setMode] = useState<SignInMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; field?: "email" | "password" } | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const id = useId();

  useEffect(() => {
    if (autoFocus) emailRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const signingUp = mode === "signup";
  const pwLong = password.length >= MIN_PW;

  const switchMode = () => {
    setMode(signingUp ? "login" : "signup");
    setError(null);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!EMAIL.test(email.trim())) {
      setError({ text: "Enter an email like name@gmail.com", field: "email" });
      emailRef.current?.focus();
      return;
    }
    if (!password) {
      setError({ text: "Enter your password", field: "password" });
      pwRef.current?.focus();
      return;
    }
    if (signingUp && !pwLong) {
      setError({ text: `Your password needs at least ${MIN_PW} characters`, field: "password" });
      pwRef.current?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const u = signingUp ? await signup(email.trim(), password) : await login(email.trim(), password);
      await onSuccess(mode, u.email);
    } catch (err) {
      const e2 = err as ApiError;
      const field = e2.field === "email" || e2.field === "password" ? e2.field : undefined;
      setError({ text: e2.message || "Something went wrong. Try again.", field });
      setBusy(false);
    }
  }

  const errFor = (f: "email" | "password") => (error?.field === f ? error.text : null);
  const general = error && !error.field ? error.text : null;
  const label = submitLabel?.[mode] ?? (signingUp ? "Create account" : "Log in");

  return (
    <form className="signin-form" onSubmit={onSubmit} noValidate>
      <h1 className="signin-title">{title[mode]}</h1>
      {lead?.[mode] && <p className="signin-lead">{lead[mode]}</p>}

      <div className="signin-field">
        <label htmlFor={`${id}-email`}>Email</label>
        <input
          ref={emailRef}
          id={`${id}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!errFor("email")}
          aria-describedby={errFor("email") ? `${id}-email-err` : `${id}-email-help`}
        />
        {errFor("email") ? (
          <p id={`${id}-email-err`} className="signin-err" role="alert">
            <Icon name="alert" size={16} /> {errFor("email")}
          </p>
        ) : (
          signingUp && (
            <p id={`${id}-email-help`} className="signin-help">
              We only use it to log you in.
            </p>
          )
        )}
      </div>

      <div className="signin-field">
        <label htmlFor={`${id}-pw`}>{signingUp ? "Make a password" : "Password"}</label>
        <div className="signin-pw">
          <input
            ref={pwRef}
            id={`${id}-pw`}
            type={showPw ? "text" : "password"}
            autoComplete={signingUp ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errFor("password")}
            aria-describedby={errFor("password") ? `${id}-pw-err` : signingUp ? `${id}-pw-rule` : undefined}
          />
          <button type="button" onClick={() => setShowPw((s) => !s)} aria-pressed={showPw}>
            {showPw ? "Hide" : "Show"}
          </button>
        </div>
        {errFor("password") ? (
          <p id={`${id}-pw-err`} className="signin-err" role="alert">
            <Icon name="alert" size={16} /> {errFor("password")}
          </p>
        ) : (
          signingUp && (
            <p id={`${id}-pw-rule`} className={`signin-rule ${pwLong ? "is-ok" : ""}`}>
              <span aria-hidden="true">
                <Icon name="check" size={13} strokeWidth={3.4} />
              </span>
              At least {MIN_PW} characters
            </p>
          )
        )}
      </div>

      {general && (
        <p className="signin-err signin-err-box" role="alert">
          <Icon name="alert" size={16} /> {general}
        </p>
      )}

      <button type="submit" className="signin-submit" disabled={busy}>
        {busy && <Spinner />}
        {busy ? (signingUp ? "Creating your account…" : "Logging in…") : label}
      </button>

      <p className="signin-switch">
        {signingUp ? "Already have an account? " : "New here? "}
        <button type="button" onClick={switchMode}>
          {signingUp ? "Log in" : "Create an account"}
        </button>
      </p>
    </form>
  );
}
