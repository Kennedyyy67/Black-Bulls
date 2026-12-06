import { useState } from "react";
import { Icon } from "../Icon";
import { UI_LANGUAGES, useLanguage, type UiLanguage } from "../../lib/i18n";

const TODAY = new Date().toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

function HotlinesMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="utility-popover">
      <button type="button" className="utility-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        Hotlines
      </button>
      {open && (
        <div className="utility-popover-panel" role="dialog" aria-label="Nationwide hotlines">
          <p><strong>911</strong> — national emergency hotline</p>
          <p><strong>8888</strong> — Citizen's Complaint Hotline</p>
          <p className="utility-popover-note">Nationwide numbers, not Iloilo-specific. For office contact details, ask GovPath about a service.</p>
        </div>
      )}
    </div>
  );
}

function LanguagePicker() {
  const { language, setLanguage } = useLanguage();
  return (
    <label className="utility-lang">
      <Icon name="globe" size={15} />
      <select value={language} onChange={(event) => setLanguage(event.target.value as UiLanguage)} aria-label="Site language">
        {UI_LANGUAGES.map(({ id, label }) => (
          <option key={id} value={id}>{label}</option>
        ))}
      </select>
    </label>
  );
}

export function UtilityBar() {
  return (
    <div className="utility-bar">
      <span className="utility-date">{TODAY}</span>
      <nav className="utility-nav" aria-label="Utility">
        <HotlinesMenu />
        <a className="utility-link" href="https://github.com/mattnotfound11/Black-Bulls/issues" target="_blank" rel="noreferrer">Contact</a>
        <a className="utility-link" href="#about">About</a>
        <LanguagePicker />
      </nav>
    </div>
  );
}
