import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { Icon, Spinner } from "../components/Icon";
import { api, ApiError } from "../lib/api";
import { coordLabel, formatDate } from "../lib/format";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";
import type { AuditEntry, Office, Service } from "../lib/types";

type Tab = "offices" | "services" | "activity";
type KindFilter = "core" | "barangay" | "providers" | "all";

const KIND_LABEL: Record<string, string> = {
  government: "Government",
  online: "Online",
  barangay: "Barangay hall",
  "driving-school": "Driving school",
  clinic: "Clinic",
};

const ACTION_LABEL: Record<string, string> = {
  "office.update": "Edited office",
  "service.verify": "Marked service verified",
  "account.create": "Account created",
};

export default function Admin() {
  const { user, ready } = useSession();
  const toast = useToast();
  const [data, setData] = useState<{ offices: Office[]; services: Service[]; users: number; audit: AuditEntry[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("offices");
  const [filter, setFilter] = useState<KindFilter>("core");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Office | null>(null);
  const [verifying, setVerifying] = useState<string | null>(null);

  const load = () =>
    api
      .adminOverview()
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: ApiError) => setError(e.message));

  useEffect(() => {
    if (ready && user?.role === "admin") void load();
  }, [ready, user]);

  const offices = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.offices.filter((o) => {
      const kindOk =
        filter === "all" ||
        (filter === "core" && (o.kind === "government" || o.kind === "online")) ||
        (filter === "barangay" && o.kind === "barangay") ||
        (filter === "providers" && (o.kind === "driving-school" || o.kind === "clinic"));
      return kindOk && (!q || `${o.name} ${o.address} ${o.district}`.toLowerCase().includes(q));
    });
  }, [data, filter, query]);

  if (!ready) {
    return (
      <div className="page">
        <AppHeader />
        <main className="page-main">
          <div className="page-loading">
            <Spinner size={22} /> Loading…
          </div>
        </main>
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="page">
        <AppHeader />
        <main className="page-main page-center">
          <div className="empty-card">
            <div className="icon-circle">
              <Icon name="shield" size={22} />
            </div>
            <h1>Admins only</h1>
            <p>
              {user
                ? "This account doesn't have admin access to office data."
                : "Sign in with an admin account to edit office addresses, pins and verification dates."}
            </p>
            <div className="empty-actions">
              {!user && (
                <Link to="/auth?tab=login&next=%2Fadmin" className="btn-primary">
                  Admin sign in
                </Link>
              )}
              <Link to="/ask" className="btn-ghost">
                Back to GovPath
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const verify = async (s: Service) => {
    setVerifying(s.id);
    try {
      await api.adminVerifyService(s.id);
      await load();
      toast(`${s.shortTitle} marked verified today.`, "ok");
    } catch (err) {
      toast((err as ApiError).message, "error");
    } finally {
      setVerifying(null);
    }
  };

  /** The office or service an activity entry is about, by name. A new account has nothing to add. */
  const targetName = ({ action, target }: AuditEntry) => {
    if (action === "office.update") return data?.offices.find((o) => o.id === target)?.name ?? target;
    if (action === "service.verify") return data?.services.find((s) => s.id === target)?.title ?? target;
    return action === "account.create" ? null : target;
  };

  const counts = data
    ? {
        offices: data.offices.filter((o) => o.kind === "government" || o.kind === "online").length,
        halls: data.offices.filter((o) => o.kind === "barangay").length,
        approx: data.offices.filter((o) => ["district-centroid", "boundary-centre", "geocoded", "approximate", "overture", "street-address"].includes(o.coordSource)).length,
        toCheck: data.services.filter((s) => !s.cited).length,
      }
    : null;

  return (
    <div className="page">
      <AppHeader />
      <main className="page-main page-wide">
        <div className="page-head">
          <div>
            <span className="eyebrow">Admin</span>
            <h1>Office data</h1>
            <p>Keep addresses, map pins and verification dates accurate. Residents see every change immediately.</p>
          </div>
        </div>

        {counts && (
          <div className="summary-row summary-row-4">
            <div className="summary-tile">
              <span className="summary-value">{counts.offices}</span>
              <span className="summary-label">government offices</span>
            </div>
            <div className="summary-tile">
              <span className="summary-value">{counts.halls}</span>
              <span className="summary-label">barangay halls</span>
            </div>
            <div className="summary-tile tile-warn">
              <span className="summary-value">{counts.approx}</span>
              <span className="summary-label">pins to confirm</span>
            </div>
            <div className="summary-tile tile-warn">
              <span className="summary-value">{counts.toCheck}</span>
              <span className="summary-label">services with sources to check</span>
            </div>
          </div>
        )}

        <div className="admin-tabs" role="tablist">
          {(["offices", "services", "activity"] as Tab[]).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "is-on" : ""} onClick={() => setTab(t)}>
              {t === "offices" ? "Offices & pins" : t === "services" ? "Services" : "Activity"}
            </button>
          ))}
        </div>

        {error && (
          <div className="notice notice-warn">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}
        {!data && !error && (
          <div className="page-loading">
            <Spinner size={22} /> Loading office data…
          </div>
        )}

        {data && tab === "offices" && (
          <section className="admin-panel">
            <div className="admin-toolbar">
              <div className="search-field">
                <Icon name="search" size={16} />
                <input
                  type="search"
                  placeholder="Search name, address or district"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search offices"
                />
              </div>
              <div className="segmented" role="group" aria-label="Office type">
                {(
                  [
                    ["core", "Offices"],
                    ["barangay", "Barangay halls"],
                    ["providers", "Providers"],
                    ["all", "All"],
                  ] as Array<[KindFilter, string]>
                ).map(([k, label]) => (
                  <button key={k} type="button" className={filter === k ? "is-on" : ""} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Office</th>
                    <th>Address</th>
                    <th>Map pin</th>
                    <th>Last verified</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {offices.map((o) => (
                    <tr key={o.id}>
                      <td data-label="Office">
                        <div className="cell-title">{o.name}</div>
                        <div className="cell-sub">
                          {KIND_LABEL[o.kind]} · {o.district}
                        </div>
                      </td>
                      <td data-label="Address" className="cell-addr">
                        {o.address}
                        {o.phone ? <div className="cell-sub">{o.phone}</div> : null}
                      </td>
                      <td data-label="Map pin">
                        {o.lat !== null && o.lng !== null ? (
                          <>
                            <div className="mono">
                              {o.lat.toFixed(5)}, {o.lng.toFixed(5)}
                            </div>
                            <span className={`tag ${["supplied-plus-code", "cross-checked", "osm"].includes(o.coordSource) ? "tag-ok" : o.coordSource === "none" ? "tag-muted" : "tag-warn"}`}>
                              {coordLabel(o)}
                            </span>
                          </>
                        ) : (
                          <span className="tag tag-muted">Online</span>
                        )}
                      </td>
                      <td data-label="Last verified">{formatDate(o.lastVerified)}</td>
                      <td className="cell-actions">
                        <button type="button" className="btn-ghost btn-sm" onClick={() => setEditing(o)}>
                          <Icon name="edit" size={14} /> Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                  {offices.length === 0 && (
                    <tr>
                      <td colSpan={5} className="cell-empty">
                        No offices match “{query}”.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="table-foot">Showing {offices.length} of {data.offices.length} locations.</p>
          </section>
        )}

        {data && tab === "services" && (
          <section className="admin-panel">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Sources</th>
                    <th>Last verified</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {data.services.map((s) => (
                    <tr key={s.id}>
                      <td data-label="Service">
                        <div className="cell-title">{s.title}</div>
                        <div className="cell-sub">{s.officeLabel}</div>
                      </td>
                      <td data-label="Sources">
                        <span className={`tag ${s.cited ? "tag-ok" : "tag-warn"}`}>{s.cited ? "Cited" : "To check"}</span>
                        <div className="cell-sub">
                          {s.sources.length} source{s.sources.length === 1 ? "" : "s"} · {s.toVerify.length} open item
                          {s.toVerify.length === 1 ? "" : "s"}
                        </div>
                      </td>
                      <td data-label="Last verified">
                        {formatDate(s.lastChecked)}
                        {s.verifiedByAdmin && <div className="cell-sub">by {s.verifiedByAdmin.by}</div>}
                      </td>
                      <td className="cell-actions">
                        <button type="button" className="btn-ghost btn-sm" disabled={verifying === s.id} onClick={() => void verify(s)}>
                          {verifying === s.id ? <Spinner /> : <Icon name="check" size={14} />} Verified today
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {data && tab === "activity" && (
          <section className="admin-panel">
            {data.audit.length === 0 ? (
              <p className="cell-empty">No activity yet.</p>
            ) : (
              <ul className="activity">
                {data.audit.map((a, i) => (
                  <li key={i}>
                    <span className="activity-dot" />
                    <div>
                      <div className="cell-title">{ACTION_LABEL[a.action] ?? a.action}</div>
                      <div className="cell-sub">
                        {[a.by, targetName(a), new Date(a.at).toLocaleString()].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      {editing && (
        <EditOffice
          office={editing}
          onClose={() => setEditing(null)}
          onSaved={(o) => {
            setData((d) => (d ? { ...d, offices: d.offices.map((x) => (x.id === o.id ? o : x)) } : d));
            setEditing(null);
            toast(`Saved ${o.shortName}.`, "ok");
            void load();
          }}
        />
      )}
    </div>
  );
}

function EditOffice({ office, onClose, onSaved }: { office: Office; onClose: () => void; onSaved: (o: Office) => void }) {
  const [form, setForm] = useState({
    name: office.name,
    shortName: office.shortName,
    address: office.address,
    phone: office.phone ?? "",
    lat: office.lat?.toString() ?? "",
    lng: office.lng?.toString() ?? "",
    lastVerified: office.lastVerified ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  // keyboard focus moves into the dialog, stays there while it is open, and goes back afterwards.
  // The dialog itself takes it, not a field, so a phone doesn't raise its keyboard straight away.
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const box = dialog.current!;
    box.focus();
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const stops = box.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)");
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      const leaving = !box.contains(at) || (e.shiftKey ? at === first || at === box : at === last);
      if (!leaving) return;
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    };
    document.addEventListener("keydown", onTab);
    return () => {
      document.removeEventListener("keydown", onTab);
      opener?.focus();
    };
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const patch: Partial<Office> = {
      name: form.name,
      shortName: form.shortName,
      address: form.address,
      phone: form.phone,
      lastVerified: form.lastVerified || null,
    };
    if (office.lat !== null) {
      patch.lat = Number(form.lat);
      patch.lng = Number(form.lng);
    }
    try {
      const { office: saved } = await api.adminUpdateOffice(office.id, patch);
      onSaved(saved);
    } catch (err) {
      const e2 = err as ApiError;
      setError({ text: e2.message, field: e2.field });
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="edit-title" ref={dialog} tabIndex={-1}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">{KIND_LABEL[office.kind]}</span>
            <h2 id="edit-title">Edit office</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="x" size={18} />
          </button>
        </div>
        <form className="modal-form" onSubmit={submit}>
          <div className="field">
            <label htmlFor="f-name">Name</label>
            <input id="f-name" value={form.name} onChange={set("name")} aria-invalid={error?.field === "name"} />
          </div>
          <div className="field">
            <label htmlFor="f-short">Short name (map label)</label>
            <input id="f-short" value={form.shortName} onChange={set("shortName")} />
          </div>
          <div className="field">
            <label htmlFor="f-addr">Street address and exact entrance</label>
            <input id="f-addr" value={form.address} onChange={set("address")} aria-invalid={error?.field === "address"} />
          </div>
          <div className="field-row">
            <div className="field">
              <label htmlFor="f-phone">Phone</label>
              <input id="f-phone" value={form.phone} onChange={set("phone")} inputMode="tel" />
            </div>
            <div className="field">
              <label htmlFor="f-verified">Last verified</label>
              <input id="f-verified" type="date" value={form.lastVerified} onChange={set("lastVerified")} aria-invalid={error?.field === "lastVerified"} />
            </div>
          </div>
          {office.lat !== null && (
            <div className="field-row">
              <div className="field">
                <label htmlFor="f-lat">Latitude</label>
                <input id="f-lat" required value={form.lat} onChange={set("lat")} inputMode="decimal" aria-invalid={error?.field === "lat"} />
              </div>
              <div className="field">
                <label htmlFor="f-lng">Longitude</label>
                <input id="f-lng" required value={form.lng} onChange={set("lng")} inputMode="decimal" aria-invalid={error?.field === "lng"} />
              </div>
            </div>
          )}
          {error && (
            <div className="form-error" role="alert">
              <Icon name="alert" size={15} /> {error.text}
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? <Spinner /> : null} Save changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
