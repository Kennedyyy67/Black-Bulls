import { useMemo } from "react";
import { Icon, Spinner } from "./Icon";
import { formatDate, formatDistance, hasPin, ILOILO_CENTER, tagTone } from "../lib/format";
import { NEED_LABEL, suggestProviders } from "../lib/providers";
import { useToast } from "../lib/toast";
import type { Intent, Office, Service } from "../lib/types";

export interface AnswerData {
  service: Service;
  office: Office | null;
  barangay: Office | null;
  intent: Intent;
  alternatives: Array<{ id: string; title: string }>;
}

/** True once every requirement on the "What to bring" list is ticked. Routing waits for this. */
export function checklistDone(service: Service, ready: readonly string[] | undefined): boolean {
  const have = new Set(ready ?? []);
  return service.requirements.every((r) => have.has(r.label));
}

interface Props {
  data: AnswerData;
  /** requirement labels the resident has ticked as ready */
  ready: string[];
  onToggle: (label: string) => void;
  /** bumps each time a locked route is tapped, to draw the eye back to the list */
  nudge: number;
  onLocked: () => void;
  /** whether the map panel is open, and a way to open it on this answer's office */
  mapOpen: boolean;
  onShowMap: () => void;
  active: boolean;
  saved: boolean;
  saving: boolean;
  routing: boolean;
  barangayHalls: Office[];
  districts: string[];
  onRoute: () => void;
  onSave: () => void;
  onBarangay: (hall: Office) => void;
  onAsk: (serviceId: string) => void;
  onShowProviders: () => void;
  /** driving schools and clinics, and where the resident is (null = measure from the LTO office) */
  providers: Office[];
  providerFrom: { point: [number, number]; label: string } | null;
  onProvider: (o: Office) => void;
  onFocus: () => void;
  /** switch this answer to the step-by-step guide */
  onGuide?: () => void;
}

const SOURCE_STATUS: Record<string, string> = {
  verified: "Listed as verified",
  "to-check": "Source to check",
  related: "Related service only",
  "office-only": "Office existence only",
};

/** One answer: the facts first, then a tickable list of what to bring, details on demand, and the sources last. */
export function AnswerCard({
  data,
  ready: readyList,
  onToggle,
  nudge,
  onLocked,
  mapOpen,
  onShowMap,
  active,
  saved,
  saving,
  routing,
  barangayHalls,
  districts,
  onRoute,
  onSave,
  onBarangay,
  onAsk,
  onShowProviders,
  providers,
  providerFrom,
  onProvider,
  onFocus,
  onGuide,
}: Props) {
  const toast = useToast();
  const { service: s, office, intent, alternatives } = data;
  const isBarangay = s.officeId === "barangay";
  const isOnline = office?.kind === "online";
  const needsBarangay = isBarangay && !data.barangay;
  const ready = new Set(readyList);
  const done = checklistDone(s, readyList);

  const grouped = useMemo(
    () => districts.map((d) => ({ district: d, halls: barangayHalls.filter((h) => h.district === d) })),
    [districts, barangayHalls],
  );

  const origin: [number, number] = providerFrom?.point ?? (hasPin(office) ? [office.lat, office.lng] : ILOILO_CENTER);
  const originLabel = providerFrom?.label ?? office?.shortName ?? "the LTO office";
  const nearby = useMemo(
    () => suggestProviders(s.id, providers, origin),
    [s.id, providers, origin[0], origin[1]], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const mandatoryFirst = [...s.requirements].sort((a, b) => (a.level === b.level ? 0 : a.level === "Mandatory" ? -1 : 1));
  const feeDetail = s.fees.length > 1 || s.fees.some((f) => f.note);
  const officeName = isBarangay && data.barangay ? data.barangay.name : office?.name ?? s.officeLabel;

  const toggle = onToggle;

  const copy = async () => {
    const text = [
      s.title,
      `Fee: ${s.headline.fee} · Processing: ${s.headline.time}`,
      `Where: ${officeName}${office?.address ? `, ${office.address}` : ""}`,
      "",
      "What to bring:",
      ...mandatoryFirst.map((r) => `• ${r.label} (${r.level})`),
      "",
      `Source: ${s.sources[0]?.title ?? "GovPath reference"}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast("Answer copied.", "ok");
    } catch {
      toast("Couldn't copy. Select the text instead.", "error");
    }
  };

  return (
    <article
      className={`ans ${active ? "is-active" : ""}`}
      aria-label={`Answer: ${s.title}`}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button, a, select, summary, input, label")) onFocus();
      }}
    >
      <header className="ans-title">
        <h3>{s.title}</h3>
        {hasPin(data.barangay ?? office) &&
          (active && mapOpen ? (
            <span className="ans-onmap">On the map</span>
          ) : (
            <button type="button" className="ans-onmap is-link" onClick={onShowMap}>
              Show on map
            </button>
          ))}
      </header>

      <div className="ans-office">
        <Icon name={isOnline ? "globe" : "pin"} size={16} />
        <div>
          <strong>{officeName}</strong>
          <span>{isOnline ? "Online service. No office visit needed." : office ? `${office.address}${office.phone ? ` · ${office.phone}` : ""}` : s.officeLabel}</span>
        </div>
      </div>

      {isBarangay && (
        <div className={`ans-brgy ${needsBarangay ? "is-needed" : ""}`}>
          <label htmlFor={`brgy-${s.id}`}>{needsBarangay ? "Which barangay do you live in?" : "Your barangay"}</label>
          <div className="ans-select">
            <select
              id={`brgy-${s.id}`}
              value={data.barangay?.id ?? ""}
              onChange={(e) => {
                const hall = barangayHalls.find((h) => h.id === e.target.value);
                if (hall) onBarangay(hall);
              }}
            >
              <option value="" disabled>
                Choose from 180 barangays…
              </option>
              {grouped.map((g) => (
                <optgroup key={g.district} label={g.district}>
                  {g.halls.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.shortName.replace(/^Brgy\. /, "")}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <Icon name="chevron-down" size={16} />
          </div>
        </div>
      )}

      <div className="ans-facts">
        <div>
          <small>Fee</small>
          <b>{s.headline.fee}</b>
        </div>
        <div>
          <small>Processing time</small>
          <b>{s.headline.time}</b>
          <em>
            {s.processing.kind === "published"
              ? "Published service standard"
              : s.processing.kind === "supplied"
                ? "Supplied estimate"
                : "Time not published"}
          </em>
        </div>
      </div>

      <section className="ans-bring" aria-label="What to bring">
        <p className="ans-sub">
          What to bring
          <small className={done ? "is-done" : ""}>
            {done ? "All ready" : `${ready.size} of ${mandatoryFirst.length} ready`}
          </small>
        </p>
        <ul key={nudge} className={nudge > 0 ? "is-nudged" : ""}>
          {mandatoryFirst.map((r) => {
            const on = ready.has(r.label);
            return (
              <li key={r.label}>
                <button type="button" role="checkbox" aria-checked={on} className="ans-check" onClick={() => toggle(r.label)}>
                  <span className="ans-box" aria-hidden="true">
                    <Icon name="check" size={13} strokeWidth={3.2} />
                  </span>
                  <span className="ans-req">{r.label}</span>
                  <span className={`ans-level tone-${tagTone(r.level)}`}>{r.level}</span>
                </button>
                {r.related && (
                  <button type="button" className="ans-related" onClick={() => onAsk(r.related!)}>
                    How to get this
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="ans-more">
        {feeDetail && (
          <details open={intent === "fee"}>
            <summary>
              Fee breakdown <span className="ans-count">{s.fees.length}</span>
              <Icon name="chevron-down" size={16} />
            </summary>
            <ul className="ans-fees">
              {s.fees.map((f) => (
                <li key={f.label}>
                  <div>
                    <span>{f.label}</span>
                    <span className={`ans-fee tone-${tagTone(f.tag)}`}>
                      {f.amount ?? f.tag}
                      {f.amount && <em> · {f.tag}</em>}
                    </span>
                  </div>
                  {f.note && <p>{f.note}</p>}
                </li>
              ))}
            </ul>
            {s.feesNeedConfirmation && <p className="ans-foot-note">Supplied amounts need confirmation at the office.</p>}
          </details>
        )}

        <details open={intent === "steps"}>
          <summary>
            How to apply <span className="ans-count">{s.steps.length} steps</span>
            <Icon name="chevron-down" size={16} />
          </summary>
          <ol className="ans-steps">
            {s.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </details>

        {(s.processing.counter || s.processing.release || s.processing.note) && (
          <details open={intent === "time"}>
            <summary>
              Processing details
              <Icon name="chevron-down" size={16} />
            </summary>
            <dl className="ans-proc">
              {s.processing.counter && (
                <>
                  <dt>{s.processing.kind === "published" ? "Service standard" : "Counter / online"}</dt>
                  <dd>{s.processing.counter}</dd>
                </>
              )}
              {s.processing.release && (
                <>
                  <dt>End-to-end release</dt>
                  <dd>{s.processing.release}</dd>
                </>
              )}
              {s.processing.note && (
                <>
                  <dt>{s.processing.kind === "published" ? "Exception" : "Note"}</dt>
                  <dd>{s.processing.note}</dd>
                </>
              )}
            </dl>
          </details>
        )}

        {s.toVerify.length > 0 && (
          <details className="is-warn">
            <summary>
              Still to verify <span className="ans-count">{s.toVerify.length}</span>
              <Icon name="chevron-down" size={16} />
            </summary>
            <ul className="ans-verify">
              {s.toVerify.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <div className="ans-actions">
        <button type="button" className="ask-icon" onClick={() => void copy()} aria-label="Copy answer" title="Copy answer">
          <Icon name="copy" size={16} />
        </button>
        {s.link && !isOnline && (
          <a className="ask-icon" href={s.link} target="_blank" rel="noreferrer" aria-label="Official page" title="Official page">
            <Icon name="external" size={16} />
          </a>
        )}
        <span className="ans-spacer" />
        {onGuide && (
          <button type="button" className="ask-glass" onClick={onGuide}>
            <Icon name="list" size={16} /> Step by step
          </button>
        )}
        <button type="button" className={`ask-glass ${saved ? "is-on" : ""}`} onClick={onSave} disabled={saving}>
          {saving ? <Spinner /> : <Icon name={saved ? "bookmark-check" : "bookmark"} size={16} />}
          {saved ? "Saved" : "Save"}
        </button>
        {isOnline ? (
          <a className="ask-tint" href={s.link ?? office?.link ?? "#"} target="_blank" rel="noreferrer">
            Open official portal <Icon name="external" size={15} />
          </a>
        ) : (
          <button
            type="button"
            className={`ask-tint ${!done && !needsBarangay ? "is-locked" : ""}`}
            onClick={done ? onRoute : onLocked}
            disabled={needsBarangay || routing}
            aria-disabled={!done || undefined}
            title={done ? undefined : "Tick everything on the list first"}
          >
            {routing ? <Spinner /> : <Icon name={done || needsBarangay ? "navigate" : "lock"} size={15} />}
            {needsBarangay ? "Pick your barangay first" : routing ? "Finding route…" : "Route me there"}
          </button>
        )}
      </div>

      {nearby.length > 0 && (
        <section className="ans-providers" aria-label="Suggested providers">
          <p className="ans-sub">Get these first <small>nearest to {originLabel}</small></p>
          {nearby.map((g) =>
            g.items.length === 0 ? null : (
              <div key={g.kind}>
                <div className="ans-provider-kind">{NEED_LABEL[g.kind]}</div>
                <ul>
                  {g.items.map(({ o, d }) => (
                    <li key={o.id}>
                      <button type="button" onClick={() => onProvider(o)}>
                        <span>
                          <strong>{o.name}</strong>
                          <small>{o.address}</small>
                        </span>
                        <em>{formatDistance(d)}</em>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )}
          <p className="ans-foot-note">Pins are approximate. Confirm accreditation and fees with the provider or LTO first.</p>
        </section>
      )}

      {s.providers && (
        <button type="button" className="ans-provider-cta" onClick={onShowProviders}>
          <span>
            <strong>Need a TDC, PDC or medical certificate first?</strong>
            Show driving schools and clinics on the map
          </span>
          <Icon name="chevron" size={16} />
        </button>
      )}

      {alternatives.length > 0 && (
        <div className="ans-alts">
          <span>Did you mean</span>
          {alternatives.map((a) => (
            <button key={a.id} type="button" className="ask-glass" onClick={() => onAsk(a.id)}>
              {a.title}
            </button>
          ))}
        </div>
      )}

      <footer className="ans-cites">
        <h4>Sources</h4>
        <ol>
          {s.sources.map((src) => (
            <li key={src.title}>
              <span>{src.title}</span>
              <span className="ans-cite-meta">
                <span className={`ans-cite-status is-${src.status}`}>{SOURCE_STATUS[src.status] ?? "Listed"}</span>
                {src.checked ? ` · checked ${formatDate(src.checked)}` : ""}
              </span>
            </li>
          ))}
        </ol>
        {s.verifiedByAdmin && (
          <p className="ans-admin">
            <Icon name="shield" size={14} /> Re-verified by a GovPath admin on {formatDate(s.verifiedByAdmin.date)}
          </p>
        )}
      </footer>
    </article>
  );
}
