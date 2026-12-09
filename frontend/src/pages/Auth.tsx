import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { Icon } from "../components/Icon";
import { SignInForm, type SignInMode } from "../components/auth/SignInForm";
import { api } from "../lib/api";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";

/** only allow same-site relative redirects */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/ask";
  return raw;
}

/** The sign-in page: one card, nothing else. Reached from the Sign in buttons, so it opens on Log in. */
export default function Auth() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, ready, setChecklist } = useSession();
  const [saveTitle, setSaveTitle] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const next = safeNext(params.get("next"));
  const saveId = params.get("save");
  const barangayId = params.get("barangay");
  // a save link means a first visit is likely; the Sign in button means someone coming back
  const mode: SignInMode = params.get("tab") === "signup" || (saveId && params.get("tab") !== "login") ? "signup" : "login";
  // pages that need an account would only bounce back here
  const browse = next === "/checklist" || next === "/admin" ? "/ask" : next;

  useEffect(() => {
    if (!saveId) return;
    api
      .service(saveId)
      .then(({ service }) => setSaveTitle(service.shortTitle ?? service.title))
      .catch(() => setSaveTitle(null));
  }, [saveId]);

  // already signed in → nothing to do here
  useEffect(() => {
    if (ready && user && !leaving) navigate(next, { replace: true });
  }, [ready, user, leaving, navigate, next]);

  async function onSuccess(m: SignInMode, email: string) {
    setLeaving(true);
    if (saveId) {
      // signed in either way; a failed save is reported, not a reason to stay here
      try {
        const { items } = await api.saveToChecklist(saveId, barangayId);
        setChecklist(items);
        toast(`Saved to your checklist${saveTitle ? `: ${saveTitle}` : ""}.`, "ok");
      } catch {
        toast("You're logged in, but the checklist didn't save. Tap Save again.", "error");
      }
    } else {
      toast(m === "signup" ? "Account made. Your checklist will be here next time." : `Welcome back, ${email}.`, "ok");
    }
    navigate(next, { replace: true });
  }

  return (
    <div className="signin-page">
      <header className="signin-top">
        <Link to="/" className="signin-brand" aria-label="GovPath home">
          <LogoMark size={34} />
          GovPath
        </Link>
        <Link to={browse} className="signin-back">
          <Icon name="arrow-left" size={17} /> Back
        </Link>
      </header>

      <main className="signin-stage">
        <div className="signin-card">
          <SignInForm
            initialMode={mode}
            autoFocus={window.matchMedia("(hover: hover) and (pointer: fine)").matches}
            title={{
              signup: saveTitle ? `Save ${saveTitle}` : "Save your checklist",
              login: "Welcome back",
            }}
            lead={{
              signup: "Keep your ticked documents for your next visit, on any phone or computer.",
              login: "Log in to see your saved checklist.",
            }}
            submitLabel={saveId ? { signup: "Create account and save", login: "Log in and save" } : undefined}
            onSuccess={onSuccess}
          />
          <Link to={browse} className="signin-later">
            Not now, keep browsing
          </Link>
        </div>
      </main>
    </div>
  );
}
