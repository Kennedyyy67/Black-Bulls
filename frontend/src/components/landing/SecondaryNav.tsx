import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { HotlinesMenu } from "./TopBar";
import type { Category } from "../../lib/types";

const SERVICE_CATEGORIES: ReadonlyArray<{ id: Category; label: string }> = [
  { id: "barangay", label: "Barangay documents" },
  { id: "civil", label: "ID & civil records" },
  { id: "business", label: "Business & tax" },
  { id: "nbi", label: "NBI Clearance" },
  { id: "lto", label: "LTO & Driving" },
  { id: "social", label: "PhilHealth & SSS" },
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
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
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
  return (
    <nav className="secondary-nav" aria-label="Site sections">
      <div className="secondary-nav-inner">
        <a href="#top" className="secnav-tab secnav-tab-active">Home</a>

        <Dropdown label="Iloilo">
          <a href="#about" role="menuitem">About GovPath</a>
          <Link to="/?category=barangay#services" role="menuitem">Barangay halls</Link>
          <div className="secnav-panel-hotlines" role="menuitem" onClick={(event) => event.stopPropagation()}>
            <HotlinesMenu />
          </div>
        </Dropdown>

        <Dropdown label="Services">
          {SERVICE_CATEGORIES.map(({ id, label }) => (
            <Link key={id} to={`/?category=${encodeURIComponent(id)}#services`} role="menuitem">
              {label}
            </Link>
          ))}
        </Dropdown>

        <Dropdown label="Guides">
          <a href="#how" role="menuitem">How it works</a>
          <a href="#solution" role="menuitem">What you get</a>
        </Dropdown>

        <a href="#services" className="secnav-tab">Directory</a>
        <a href="#how" className="secnav-tab">How it works</a>
        <a href="#solution" className="secnav-tab">What you get</a>
      </div>
    </nav>
  );
}
