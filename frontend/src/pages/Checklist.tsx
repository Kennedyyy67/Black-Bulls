import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { Icon, Spinner } from "../components/Icon";
import { api, ApiError } from "../lib/api";
import { formatDate, tagTone } from "../lib/format";
import { useSession } from "../lib/session";
import { useToast } from "../lib/toast";
import type { ChecklistItem, Service } from "../lib/types";

/** most-requested services first — used to suggest what to add next */
const POPULAR = [
  "iloilo-barangay-clearance-personal",
  "psa-birth-certificate",
  "nbi-clearance-regular",
  "iloilo-ctc-individual",
  "iloilo-barangay-certification-first-time-jobseeker",
  "nbi-clearance-first-time-jobseeker",
  "philhealth-membership-registration",
  "sss-membership-registration",
  "lto-student-driver-permit",
  "psa-cenomar",
];

export default function Checklist() {
  const { user, ready, checklist, setChecklist } = useSession();
  const toast = useToast();
  const [pending, setPending] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Service[]>([]);

  useEffect(() => {
    api
      .services()
      .then((d) => setCatalog(d.services))
      .catch(() => setCatalog([]));
  }, []);

  if (!ready) {
    return (
      <div className="page">
        <AppHeader />
        <main className="page-main">
          <div className="page-loading">
            <Spinner size={22} /> Loading your checklist…
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="page">
        <AppHeader />
        <main className="page-main">
          <div className="page-head">
            <div>
              <span className="eyebrow">Saved across visits</span>
              <h1>Your checklist</h1>
              <p>Keep every document you need in one place, and tick them off as you gather them before your trip.</p>
            </div>
          </div>
          <div className="checklist-grid">
            <div className="cta-card">
              <div className="icon-circle">
                <Icon name="list" size={22} />
              </div>
              <h2>Your checklist lives in your account</h2>
              <p>Asking, the map and routing all work without one. Sign in only if you want your documents saved for next time.</p>
              <ol className="cta-steps">
                <li>
                  <span className="step-num">1</span>
                  <span>Ask about the service you need</span>
                </li>
                <li>
                  <span className="step-num">2</span>
                  <span>
                    Tap <strong>Save to checklist</strong> on the answer card
                  </span>
                </li>
                <li>
                  <span className="step-num">3</span>
                  <span>Tick off each document as you get it</span>
                </li>
              </ol>
              <div className="cta-actions">
                <Link to="/auth?next=%2Fchecklist" className="btn-primary">
                  Sign in or create account
                </Link>
                <Link to="/ask" className="btn-ghost">
                  Ask a question instead
                </Link>
              </div>
            </div>
            <SamplePreview />
          </div>
        </main>
      </div>
    );
  }

  const toggle = async (item: ChecklistItem, label: string) => {
    const has = item.checked.includes(label);
    const checked = has ? item.checked.filter((x) => x !== label) : [...item.checked, label];
    // optimistic
    setChecklist(checklist.map((c) => (c.serviceId === item.serviceId ? { ...c, checked } : c)));
    try {
      const { items } = await api.updateChecklist(item.serviceId, { checked });
      setChecklist(items);
    } catch (err) {
      toast((err as ApiError).message, "error");
      setChecklist(checklist);
    }
  };

  const remove = async (item: ChecklistItem) => {
    setPending(item.serviceId);
    try {
      const { items } = await api.removeFromChecklist(item.serviceId);
      setChecklist(items);
      toast(`Removed ${item.service.shortTitle} from your checklist.`, "info");
    } catch (err) {
      toast((err as ApiError).message, "error");
    } finally {
      setPending(null);
    }
  };

  const totalReq = checklist.reduce((a, c) => a + c.service.requirements.length, 0);
  const totalDone = checklist.reduce((a, c) => a + c.checked.length, 0);
  const ready100 = checklist.filter((c) => c.checked.length === c.service.requirements.length).length;

  return (
    <div className="page">
      <AppHeader />
      <main className="page-main">
        <div className="page-head">
          <div>
            <span className="eyebrow">Saved across visits</span>
            <h1>Your checklist</h1>
            <p>Tick off each document as you gather it. Conditional items depend on your situation — confirm them at the office.</p>
          </div>
          <Link to="/ask" className="btn-primary">
            <Icon name="chat" size={16} /> Ask another question
          </Link>
        </div>

        {checklist.length > 0 && (
          <div className="summary-row">
            <div className="summary-tile">
              <span className="summary-value">{checklist.length}</span>
              <span className="summary-label">service{checklist.length === 1 ? "" : "s"} saved</span>
            </div>
            <div className="summary-tile">
              <span className="summary-value">
                {totalDone}/{totalReq}
              </span>
              <span className="summary-label">documents ready</span>
            </div>
            <div className="summary-tile">
              <span className="summary-value">{ready100}</span>
              <span className="summary-label">ready for the trip</span>
            </div>
          </div>
        )}

        {checklist.length === 0 ? (
          <div className="checklist-grid">
            <div className="cta-card">
              <div className="icon-circle">
                <Icon name="bookmark" size={22} />
              </div>
              <h2>Nothing saved yet</h2>
              <p>Ask about a service and tap “Save to checklist” on the answer card. It shows up here with every document to bring.</p>
              <div className="cta-actions">
                <Link to="/ask?q=What%20do%20I%20need%20for%20a%20barangay%20clearance%3F" className="btn-primary">
                  Try: barangay clearance
                </Link>
                <Link to="/ask" className="btn-ghost">
                  Ask your own question
                </Link>
              </div>
            </div>
            <AddMore catalog={catalog} saved={new Set()} />
          </div>
        ) : (
          <div className="checklist-grid">
            {checklist.map((item) => {
              const s = item.service;
              const done = item.checked.length;
              const total = s.requirements.length;
              const pct = total ? Math.round((done / total) * 100) : 0;
              return (
                <article key={item.serviceId} className="check-card">
                  <div className="check-head">
                    <div>
                      <h2>{s.title}</h2>
                      <div className="check-office">
                        <Icon name={item.office?.kind === "online" ? "globe" : "pin"} size={14} />
                        {item.office?.name ?? s.officeLabel}
                      </div>
                    </div>
                    <span className={`cited ${s.cited ? "" : "cited-warn"}`}>{s.cited ? "Cited" : "Source to check"}</span>
                  </div>

                  <div className="progress" aria-label={`${done} of ${total} documents ready`}>
                    <div className="progress-bar">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                    <span className="progress-text">
                      {done} of {total} ready
                    </span>
                  </div>

                  <ul className="check-list">
                    {s.requirements.map((r) => {
                      const on = item.checked.includes(r.label);
                      const id = `${item.serviceId}-${r.label}`.replace(/[^a-z0-9-]/gi, "-");
                      return (
                        <li key={r.label} className={on ? "is-done" : ""}>
                          <input id={id} type="checkbox" checked={on} onChange={() => void toggle(item, r.label)} />
                          <label htmlFor={id}>
                            <span className="checkbox" aria-hidden="true">
                              <Icon name="check" size={13} strokeWidth={3} />
                            </span>
                            <span className="check-text">{r.label}</span>
                            <span className={`req-tag tone-${tagTone(r.level)}`}>{r.level}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="answer-facts">
                    <div>
                      <div className="fact-label">Fee</div>
                      <div className="fact-value">{s.headline.fee}</div>
                    </div>
                    <div>
                      <div className="fact-label">Processing time</div>
                      <div className="fact-value">{s.headline.time}</div>
                    </div>
                  </div>
                  <div className="answer-source">
                    Saved {formatDate(item.addedAt)} · {s.cited ? "Last verified" : "Last checked"} {formatDate(s.lastChecked)}
                  </div>

                  <div className="check-actions">
                    <Link to={`/ask?service=${encodeURIComponent(s.id)}`} className="btn-primary">
                      <Icon name="navigate" size={15} /> Open &amp; route
                    </Link>
                    <button type="button" className="btn-ghost" onClick={() => void remove(item)} disabled={pending === item.serviceId}>
                      {pending === item.serviceId ? <Spinner /> : <Icon name="trash" size={15} />} Remove
                    </button>
                  </div>
                </article>
              );
            })}
            <AddMore catalog={catalog} saved={new Set(checklist.map((c) => c.serviceId))} />
          </div>
        )}
      </main>
    </div>
  );
}

function AddMore({ catalog, saved }: { catalog: Service[]; saved: Set<string> }) {
  const picks = POPULAR.map((id) => catalog.find((s) => s.id === id))
    .filter((s): s is Service => !!s && !saved.has(s.id))
    .slice(0, 5);
  return (
    <aside className="add-card" aria-label="Add another service">
      <div className="icon-circle icon-circle-sm">
        <Icon name="sparkle" size={18} />
      </div>
      <div>
        <h2>Planning more errands?</h2>
        <p>Open a service, then tap “Save to checklist” on its answer card.</p>
      </div>
      <ul className="add-list">
        {picks.map((s) => (
          <li key={s.id}>
            <Link to={`/ask?service=${encodeURIComponent(s.id)}`} className="category-link">
              <span>{s.title}</span>
              <span className="category-meta">{s.headline.fee}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/ask" className="btn-ghost btn-block">
        Ask about something else
      </Link>
    </aside>
  );
}

/** A non-interactive example so signed-out visitors can see what they'd get. */
function SamplePreview() {
  const items: Array<[string, "Mandatory" | "Conditional", boolean]> = [
    ["Valid government-issued ID", "Conditional", true],
    ["Proof of residency", "Conditional", true],
    ["Purpose-specific supporting document", "Conditional", false],
  ];
  return (
    <article className="check-card sample-card" aria-label="Example checklist">
      <span className="sample-badge">Example</span>
      <div className="check-head">
        <div>
          <h2>Barangay Clearance for Personal Use</h2>
          <div className="check-office">
            <Icon name="pin" size={14} />
            Barangay Tabuc Suba Hall, Jaro
          </div>
        </div>
      </div>
      <div className="progress">
        <div className="progress-bar">
          <span style={{ width: "67%" }} />
        </div>
        <span className="progress-text">2 of 3 ready</span>
      </div>
      <ul className="check-list">
        {items.map(([label, level, done]) => (
          <li key={label} className={done ? "is-done" : ""}>
            <label>
              <span className="checkbox" aria-hidden="true">
                <Icon name="check" size={13} strokeWidth={3} />
              </span>
              <span className="check-text">{label}</span>
              <span className={`req-tag tone-${tagTone(level)}`}>{level}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="answer-facts">
        <div>
          <div className="fact-label">Fee</div>
          <div className="fact-value">Ask your barangay</div>
        </div>
        <div>
          <div className="fact-label">Processing time</div>
          <div className="fact-value">Not published</div>
        </div>
      </div>
      <div className="answer-source">Saved Dec 1, 2026 · Last checked Nov 24, 2026</div>
    </article>
  );
}
