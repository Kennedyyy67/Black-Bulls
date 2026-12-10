import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icon";
import { SignInForm, type SignInMode } from "./SignInForm";
import { useAuthText } from "./text";

interface Props {
  /** what is being saved, e.g. "NBI clearance" */
  title: string;
  /** e.g. "1 of 2 required ready"; left out when nothing is ticked yet */
  progress?: string;
  onClose: () => void;
  /** after signing in: save the checklist; may throw to keep the sheet open with the error */
  onSignedIn: (mode: SignInMode) => Promise<void> | void;
}

/**
 * Opens over the chat when a signed-out resident taps Save, so they never leave their answer.
 * A centred dialog on wide screens, a bottom sheet on phones.
 */
export function SignInSheet({ title, progress, onClose, onSignedIn }: Props) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const a = useAuthText();

  // on phones, opening the keyboard at once would cover the sheet; focus the sheet itself instead
  const fine = typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // what had focus (the Save button), read on first render: the form's autofocus runs before this effect
  const [back] = useState(() => document.activeElement as HTMLElement | null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!fine) sheetRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      // keep Tab inside the sheet
      if (e.key !== "Tab" || !sheetRef.current) return;
      const els = sheetRef.current.querySelectorAll<HTMLElement>("button, input, a[href]");
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      back?.focus?.({ preventScroll: true });
    };
  }, [fine, back]);

  return (
    <div className="signin-layer">
      <div className="signin-scrim" onClick={onClose} aria-hidden="true" />
      <div className="signin-sheet" role="dialog" aria-modal="true" aria-labelledby="signin-sheet-what" ref={sheetRef} tabIndex={-1}>
        <span className="signin-grab" aria-hidden="true" />
        <button type="button" className="signin-close" aria-label={a.close} onClick={onClose}>
          <Icon name="x" size={20} />
        </button>

        <div className="signin-saving" id="signin-sheet-what">
          <span className="signin-saving-icon" aria-hidden="true">
            <Icon name="bookmark" size={20} />
          </span>
          <span>
            <small>{a.saving}</small>
            <strong>{title}</strong>
            {progress && <em>{progress}</em>}
          </span>
        </div>

        <SignInForm
          initialMode="signup"
          autoFocus={fine}
          title={{ signup: a.keepSignup, login: a.keepLogin }}
          submitLabel={{ signup: a.createSave, login: a.loginSave }}
          onSuccess={(mode) => onSignedIn(mode)}
        />
      </div>
    </div>
  );
}
