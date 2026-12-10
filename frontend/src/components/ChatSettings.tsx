import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { UI_LANGUAGES, useLanguage, type UiLanguage } from "../lib/i18n";
import type { ChatSettings as Settings, ChatTextSize, ChatTheme } from "../lib/chatSettings";
import type { ChatText } from "../lib/chatStrings";

type Tab = "general" | "display" | "data";
const TABS: Array<{ id: Tab; icon: string; label: keyof ChatText }> = [
  { id: "general", icon: "globe", label: "tabGeneral" },
  { id: "display", icon: "sparkle", label: "tabDisplay" },
  { id: "data", icon: "shield", label: "tabData" },
];
/** each language greets in itself, so a resident can spot theirs without reading the others */
const SAMPLE: Record<UiLanguage, string> = { en: "Good morning", fil: "Magandang umaga", hil: "Maayong aga" };
const THEMES: Array<{ id: ChatTheme; label: keyof ChatText }> = [
  { id: "light", label: "light" },
  { id: "dark", label: "dark" },
  { id: "system", label: "auto" },
];
const SIZES: Array<{ id: ChatTextSize; label: keyof ChatText }> = [
  { id: "standard", label: "standard" },
  { id: "large", label: "large" },
  { id: "larger", label: "larger" },
];

interface Props {
  text: ChatText;
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onClose: () => void;
  hasChat: boolean;
  onClearChat: () => void;
  barangay: string | null;
  onForgetBarangay: () => void;
  signedIn: boolean;
}

/** The chat page's Settings: a tabbed window on wide screens, a full-screen page on phones. */
export function ChatSettings({ text: tx, settings, onChange, onClose, hasChat, onClearChat, barangay, onForgetBarangay, signedIn }: Props) {
  const { language, setLanguage } = useLanguage();
  const [tab, setTab] = useState<Tab>("general");
  const [confirming, setConfirming] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    tabRefs.current.general?.focus();
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !boxRef.current) return;
    // keep Tab inside the window
    const items = [...boxRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, [tabindex="0"]')].filter(
      (el) => el.tabIndex >= 0,
    );
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = TABS[(i + step + TABS.length) % TABS.length].id;
    setTab(next);
    setConfirming(false);
    tabRefs.current[next]?.focus();
  };

  return (
    <>
      <div className="gp-set-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={boxRef} className="gp-set" role="dialog" aria-modal="true" aria-labelledby="gp-set-title" onKeyDown={onKeyDown}>
        <header className="gp-set-head">
          <h2 id="gp-set-title">{tx.settings}</h2>
          <button type="button" className="gp-set-x" onClick={onClose} aria-label={tx.close}>
            <Icon name="x" size={20} />
          </button>
        </header>

        <div className="gp-set-wrap">
          <nav className="gp-set-nav" role="tablist" aria-label={tx.settings} aria-orientation="vertical">
            {TABS.map((t) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                type="button"
                role="tab"
                id={`gp-set-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="gp-set-panel"
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => {
                  setTab(t.id);
                  setConfirming(false);
                }}
                onKeyDown={onTabKey}
              >
                <Icon name={t.icon} size={17} />
                {tx[t.label]}
              </button>
            ))}
          </nav>

          <div className="gp-set-main" id="gp-set-panel" role="tabpanel" aria-labelledby={`gp-set-tab-${tab}`}>
            {tab === "general" && (
              <>
                <h3>{tx.language}</h3>
                <p className="gp-set-lead">{tx.languageLead}</p>
                <div className="gp-set-radios" role="radiogroup" aria-label={tx.language}>
                  {UI_LANGUAGES.map((l) => (
                    <button key={l.id} type="button" role="radio" aria-checked={language === l.id} className="gp-set-radio" onClick={() => setLanguage(l.id)}>
                      <span>
                        <b>{l.label}</b>
                        <small lang={l.id}>“{SAMPLE[l.id]}”</small>
                      </span>
                      <span className="gp-set-dot">{language === l.id && <Icon name="check" size={13} strokeWidth={3} />}</span>
                    </button>
                  ))}
                </div>
                <p className="gp-set-note">
                  <Icon name="info" size={16} />
                  {tx.languageNote}
                </p>
              </>
            )}

            {tab === "display" && (
              <>
                <h3>{tx.appearance}</h3>
                <p className="gp-set-lead">{tx.appearanceLead}</p>
                <div className="gp-set-themes" role="radiogroup" aria-label={tx.appearance}>
                  {THEMES.map((t) => (
                    <button key={t.id} type="button" role="radio" aria-checked={settings.theme === t.id} className="gp-set-theme" onClick={() => onChange({ theme: t.id })}>
                      <span className={`gp-set-mini is-${t.id}`} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      {tx[t.label]}
                    </button>
                  ))}
                </div>

                <h3 className="gp-set-h">{tx.textSize}</h3>
                <div className="gp-set-seg" role="radiogroup" aria-label={tx.textSize}>
                  {SIZES.map((s, i) => (
                    <button key={s.id} type="button" role="radio" aria-checked={settings.size === s.id} onClick={() => onChange({ size: s.id })}>
                      <span className={`gp-set-a is-${i}`} aria-hidden="true">
                        A
                      </span>
                      {tx[s.label]}
                    </button>
                  ))}
                </div>

                <button type="button" role="switch" aria-checked={settings.reduceMotion} className="gp-set-switch" onClick={() => onChange({ reduceMotion: !settings.reduceMotion })}>
                  <span>
                    <b>{tx.reduceMotion}</b>
                    <small>{tx.reduceMotionLead}</small>
                  </span>
                  <span className="gp-set-track" aria-hidden="true" />
                </button>
              </>
            )}

            {tab === "data" && (
              <>
                <h3>{tx.tabData}</h3>
                <p className="gp-set-lead">{tx.dataLead}</p>

                {confirming ? (
                  <div className="gp-set-confirm" role="group" aria-label={tx.clearChat}>
                    <p>{tx.clearAsk}</p>
                    <div>
                      <button
                        type="button"
                        className="gp-set-btn is-danger"
                        onClick={() => {
                          setConfirming(false);
                          onClearChat();
                        }}
                      >
                        <Icon name="trash" size={16} />
                        {tx.clear}
                      </button>
                      <button type="button" className="gp-set-btn" onClick={() => setConfirming(false)} autoFocus>
                        {tx.cancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="gp-set-btn is-wide" onClick={() => setConfirming(true)} disabled={!hasChat}>
                    <Icon name="trash" size={16} />
                    {hasChat ? tx.clearChat : tx.nothingToClear}
                  </button>
                )}

                {barangay && (
                  <div className="gp-set-kept">
                    <span>
                      <small>{tx.rememberedBarangay}</small>
                      <b>{barangay}</b>
                    </span>
                    <button type="button" className="gp-set-btn" onClick={onForgetBarangay}>
                      {tx.forget}
                    </button>
                  </div>
                )}

                {signedIn && (
                  <>
                    <p className="gp-set-lead gp-set-gap">{tx.savedLead}</p>
                    <Link to="/checklist" className="gp-set-btn is-wide">
                      <Icon name="list" size={16} />
                      {tx.savedChecklists}
                    </Link>
                  </>
                )}

                <p className="gp-set-note">
                  <Icon name="info" size={16} />
                  {tx.notOfficial}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
