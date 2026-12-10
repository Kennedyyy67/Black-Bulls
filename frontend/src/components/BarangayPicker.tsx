import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Icon } from "./Icon";
import type { Office } from "../lib/types";
import { fill } from "../lib/i18n";
import { useMapText } from "./mapText";

interface Props {
  halls: Office[];
  districts: string[];
  value: Office | null;
  onPick: (hall: Office) => void;
  /** id for the trigger, so a <label htmlFor> can point at it */
  id?: string;
  placeholder?: string;
  /** start with the list open (when the person just asked to change it) */
  defaultOpen?: boolean;
}

const name = (h: Office) => h.shortName.replace(/^Brgy\. /, "");
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** A searchable barangay list in GovPath's own style (the native menu follows the OS theme and can't be styled). */
export function BarangayPicker({ halls, districts, value, onPick, id, placeholder, defaultOpen = false }: Props) {
  const mt = useMapText();
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const groups = useMemo(() => {
    const q = fold(query.trim());
    return districts
      // a district name ("Jaro") lists all of its barangays
      .map((d) => ({ district: d, halls: halls.filter((h) => h.district === d && (!q || fold(name(h)).includes(q) || fold(d).includes(q))) }))
      .filter((g) => g.halls.length);
  }, [halls, districts, query]);
  const flat = useMemo(() => groups.flatMap((g) => g.halls), [groups]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus({ preventScroll: true });
    rootRef.current?.querySelector(".brgy-panel")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const away = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const close = () => {
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  };
  const pick = (h: Office) => {
    onPick(h);
    close();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (flat[active]) pick(flat[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  };

  let i = -1;
  return (
    <div className={`brgy-pick ${open ? "is-open" : ""}`} ref={rootRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="brgy-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <span className={value ? "" : "is-empty"}>{value ? name(value) : placeholder ?? mt.choose}</span>
        <Icon name="chevron-down" size={16} />
      </button>

      {open && (
        <div className="brgy-panel">
          <div className="brgy-search">
            <Icon name="search" size={16} />
            <input
              ref={searchRef}
              type="text"
              value={query}
              placeholder={mt.search}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKey}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={flat[active] ? `${listId}-${flat[active].id}` : undefined}
              aria-label={mt.searchLabel}
              autoComplete="off"
            />
          </div>
          <div className="brgy-list" id={listId} role="listbox" ref={listRef}>
            {groups.length === 0 && <p className="brgy-empty">{fill(mt.noMatch, { q: query })}</p>}
            {groups.map((g) => (
              <div key={g.district} role="group" aria-label={g.district}>
                <div className="brgy-group" aria-hidden="true">{g.district}</div>
                {g.halls.map((h) => {
                  i += 1;
                  const n = i;
                  const selected = value?.id === h.id;
                  return (
                    <div
                      key={h.id}
                      id={`${listId}-${h.id}`}
                      data-i={n}
                      role="option"
                      aria-selected={selected}
                      className={`brgy-option ${n === active ? "is-active" : ""}`}
                      onPointerMove={() => setActive(n)}
                      onClick={() => pick(h)}
                    >
                      {name(h)}
                      {selected && <Icon name="check" size={16} />}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
