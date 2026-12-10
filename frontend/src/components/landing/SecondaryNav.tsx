import { useTopBarText } from "./text";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { HotlinesMenu } from "./TopBar";
import { useLanguage } from "../../lib/i18n";
import type { Category } from "../../lib/types";

const SERVICE_CATEGORIES: ReadonlyArray<{ id: Category; key: "cat.barangay" | "cat.civil" | "cat.business" | "cat.nbi" | "cat.lto" | "cat.social" }> = [
  { id: "barangay", key: "cat.barangay" },
  { id: "civil", key: "cat.civil" },
  { id: "business", key: "cat.business" },
  { id: "nbi", key: "cat.nbi" },
  { id: "lto", key: "cat.lto" },
  { id: "social", key: "cat.social" },
];

function Dropdown({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
    <div
      className="secnav-dropdown"
      ref={ref}
      // hover opens it for a mouse only: a tap would open it here and the click would close it again
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpen(false)}
    >
      <button
        type="button"
        className="secnav-tab"
        aria-haspopup="true"
        aria-expanded={open}
        data-open={open || undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {label} <Icon name="chevron-down" size={14} className="secnav-chevron" />
      </button>
      {open && (
        <div className="secnav-panel" role="menu" onClick={() => setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  );
}

export function SecondaryNav() {
  const { t } = useLanguage();
  const tb = useTopBarText();
  return (
    <nav className="secondary-nav" aria-label={tb.sections}>
      <div className="secondary-nav-inner">
        <a href="#top" className="secnav-tab secnav-tab-active">{t("secnav.home")}</a>

        <Dropdown label={t("secnav.iloilo")}>
          <a href="#about" role="menuitem">{t("secnav.about")}</a>
          <Link to="/?category=barangay#services" role="menuitem">{t("secnav.barangayHalls")}</Link>
          <div className="secnav-panel-hotlines" role="menuitem" onClick={(event) => event.stopPropagation()}>
            <HotlinesMenu />
          </div>
        </Dropdown>

        <Dropdown label={t("nav.services")}>
          {SERVICE_CATEGORIES.map(({ id, key }) => (
            <Link key={id} to={`/?category=${encodeURIComponent(id)}#services`} role="menuitem">
              {t(key)}
            </Link>
          ))}
        </Dropdown>

        <Dropdown label={t("secnav.guides")}>
          <a href="#how" role="menuitem">{t("nav.how")}</a>
          <a href="#solution" role="menuitem">{t("nav.what")}</a>
        </Dropdown>

        <a href="#services" className="secnav-tab">{t("secnav.directory")}</a>
        <a href="#how" className="secnav-tab">{t("nav.how")}</a>
        <a href="#solution" className="secnav-tab">{t("nav.what")}</a>
      </div>
    </nav>
  );
}
