import { useTopBarText } from "./text";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "../Icon";
import { UI_LANGUAGES, useLanguage } from "../../lib/i18n";

// Filipino day and month names serve Hiligaynon too (Lunes, Disyembre…); browsers carry no Hiligaynon locale.
const today = (lang: string) =>
  new Date().toLocaleDateString(lang === "en" ? "en-PH" : "fil-PH", { weekday: "long", month: "long", day: "numeric" });

const HOTLINE_GROUPS: ReadonlyArray<{
  category: "disaster" | "police" | "fire" | "medical" | "cswdo" | "utilities";
  icon: string;
  color: string;
  entries: ReadonlyArray<{ name: string; numbers: ReadonlyArray<string> }>;
}> = [
  {
    category: "disaster",
    icon: "alert",
    color: "#D6453E",
    entries: [
      { name: "ICER (Iloilo City Emergency Response)", numbers: ["(033) 335-1554", "(033) 333-2333"] },
      { name: "CDRRMO Iloilo City", numbers: ["(033) 321-5404"] },
      { name: "OpCen (Operations Center)", numbers: ["+63 919 066 2330"] },
      { name: "NDRRMC Hotline", numbers: ["911", "(02) 8911-1406"] },
    ],
  },
  {
    category: "police",
    icon: "shield",
    color: "#1A4FD6",
    entries: [
      { name: "PNP Iloilo City Station", numbers: ["(033) 337-1300", "0917-540-0400"] },
      { name: "PNP Emergency Hotline", numbers: ["911"] },
      { name: "Anti-Cybercrime Group (WV)", numbers: ["(033) 509-8500"] },
    ],
  },
  {
    category: "fire",
    icon: "alert",
    color: "#E07B1A",
    entries: [
      { name: "BFP Iloilo City", numbers: ["(033) 337-1160", "160"] },
      { name: "BFP Western Visayas", numbers: ["(033) 508-8004"] },
    ],
  },
  {
    category: "medical",
    icon: "doc",
    color: "#1F9E6D",
    entries: [
      { name: "Western Visayas Medical Center", numbers: ["(033) 320-0982"] },
      { name: "Iloilo Mission Hospital", numbers: ["(033) 336-2741"] },
      { name: "St. Paul Hospital Iloilo", numbers: ["(033) 338-1027"] },
    ],
  },
  {
    category: "cswdo",
    icon: "user",
    color: "#7B4FD6",
    entries: [
      { name: "CSWDO Iloilo City (Main)", numbers: ["(033) 337-8405"] },
      { name: "CSWDO (Women & Children)", numbers: ["(033) 321-7834"] },
      { name: "CSWDO (PWD Affairs)", numbers: ["(033) 337-8406"] },
      { name: "CSWDO (Solo Parents)", numbers: ["(033) 337-8407"] },
    ],
  },
  {
    category: "utilities",
    icon: "sparkle",
    color: "#C9960C",
    entries: [
      { name: "MORE Power (Emergency)", numbers: ["(033) 509-8888"] },
      { name: "Metro Pacific Iloilo Water (MPIW)", numbers: ["+63 908-818-8552", "(033) 324-6749"] },
      { name: "Iloilo City Gas", numbers: ["(033) 320-1111"] },
    ],
  },
];

export function HotlinesMenu() {
  const [open, setOpen] = useState(false);
  const tb = useTopBarText();
  return (
    <div className="utility-popover">
      <button type="button" className="utility-link utility-button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {tb.hotlines}
      </button>
      {open && (
        <div className="utility-popover-panel hotlines-panel" role="dialog" aria-label={tb.panel}>
          {HOTLINE_GROUPS.map(({ category, icon, color, entries }) => (
            <div className="hotlines-group" key={category} style={{ "--hotline-color": color } as CSSProperties}>
              <h3><Icon name={icon} size={15} /> {tb[category]} <span>{entries.length}</span></h3>
              <ul>
                {entries.map(({ name, numbers }) => (
                  <li key={name}>
                    <span>{name}</span>
                    <span className="hotlines-numbers">
                      {numbers.map((number) => (
                        <a key={number} href={`tel:${number.replace(/[^\d+]/g, "")}`}>
                          <Icon name="navigate" size={12} /> {number}
                        </a>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="utility-popover-note">{tb.note}</p>
        </div>
      )}
    </div>
  );
}

function LanguagePicker() {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const tb = useTopBarText();
  const current = UI_LANGUAGES.find((l) => l.id === language) ?? UI_LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="utility-lang" ref={ref}>
      <button type="button" className="utility-lang-button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="globe" size={14} />
        {current.label}
        <Icon name="chevron-down" size={13} />
      </button>
      {open && (
        <ul className="utility-lang-list" role="listbox" aria-label={tb.language}>
          {UI_LANGUAGES.map(({ id, label }) => (
            <li key={id} role="option" aria-selected={id === language}>
              <button
                type="button"
                className={id === language ? "is-selected" : ""}
                onClick={() => {
                  setLanguage(id);
                  setOpen(false);
                }}
              >
                {label}
                <Icon name="check" size={14} className="lang-check" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function TopBar() {
  const { t, language } = useLanguage();
  const tb = useTopBarText();
  return (
    <div className="top-bar">
      <div className="top-bar-message">
        <span className="top-bar-tag">BETA</span>
        <span className="top-bar-date">{today(language)}</span>
        <p>{t("beta.message")}</p>
        <a href="https://github.com/mattnotfound11/Black-Bulls" target="_blank" rel="noreferrer">
          {t("beta.link")}
        </a>
      </div>
      <div className="top-bar-utility">
        <HotlinesMenu />
        <a className="utility-link" href="https://github.com/mattnotfound11/Black-Bulls/issues" target="_blank" rel="noreferrer">{tb.contact}</a>
        <a className="utility-link" href="#about">{tb.about}</a>
        <LanguagePicker />
      </div>
    </div>
  );
}
