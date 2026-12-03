import { useMemo } from "react";
import { Icon, Spinner } from "./Icon";
import { formatDate, formatDistance, hasPin, ILOILO_CENTER, tagTone } from "../lib/format";
import { NEED_LABEL, suggestProviders } from "../lib/providers";
import type { Intent, Office, Service } from "../lib/types";

export interface AnswerData {
  service: Service;
  office: Office | null;
  barangay: Office | null;
  intent: Intent;
  alternatives: Array<{ id: string; title: string }>;
}

interface Props {
  data: AnswerData;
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
}

const SOURCE_STATUS: Record<string, string> = {
  verified: "Listed as verified",
  "to-check": "To check",
  related: "Related service only",
  "office-only": "Office existence only",
};

export function AnswerCard({
  data,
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
}: Props) {
  const { service: s, office, intent, alternatives } = data;
  const isBarangay = s.officeId === "barangay";
  const isOnline = office?.kind === "online";
  const needsBarangay = isBarangay && !data.barangay;
  const sources = s.sources;
  const verifiedWord = s.cited ? "Last verified" : "Last checked";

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

  return (
    <article
      className={`answer-card ${active ? "is-active" : ""}`}
      aria-label={`Answer: ${s.title}`}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button, a, select, summary, input, label")) onFocus();
      }}
    >
      <div className="answer-head">
        <h3>{s.title}</h3>
        {s.cited ? (
          <span className="cited" title="At least one source is listed as verified in the GovPath dataset">
            Cited
          </span>
        ) : (
          <span className="cited cited-warn" title="Sources are listed but still being checked">
            Source to check
          </span>
        )}
      </div>

      <div className="answer-office">
        <Icon name={isOnline ? "globe" : "pin"} size={15} />
        <div>
          <div className="answer-office-name">{isBarangay && data.barangay ? data.barangay.name : office?.name ?? s.officeLabel}</div>
          {isOnline ? (
            <div className="answer-office-addr">Online service — no office visit needed</div>
          ) : office ? (
            <div className="answer-office-addr">
              {office.address}
              {office.phone ? ` · ${office.phone}` : ""}
            </div>
          ) : (
            <div className="answer-office-addr">{s.officeLabel}</div>
          )}
        </div>
      </div>

      {isBarangay && (
        <div className={`barangay-pick ${needsBarangay ? "is-needed" : ""}`}>
          <label htmlFor={`brgy-${s.id}`}>{needsBarangay ? "Which barangay do you live in?" : "Your barangay"}</label>
          <div className="select-wrap">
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

      <div>
        <div className="answer-label">What to bring</div>
        <ul className="bring-list">
          {mandatoryFirst.map((r) => (
            <li key={r.label}>
              <span className="bring-text">
                {r.label}
                {r.related && (
                  <button type="button" className="related-link" onClick={() => onAsk(r.related!)}>
                    Related service →
                  </button>
                )}
              </span>
              <span className={`req-tag tone-${tagTone(r.level)}`}>{r.level}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="answer-facts">
        <div>
          <div className="fact-label">Fee</div>
          <div className="fact-value">{s.headline.fee}</div>
        </div>
        <div>
          <div className="fact-label">Processing time</div>
          <div className="fact-value">{s.headline.time}</div>
        </div>
        <div className="fact-basis">
          {s.processing.kind === "published"
            ? "Published service standard"
            : s.processing.kind === "supplied"
              ? "Supplied estimate"
              : "Time not published"}
        </div>
      </div>

      <div className="answer-details">
        {feeDetail && (
          <details open={intent === "fee"}>
            <summary>
              Fee breakdown <span className="summary-count">{s.fees.length}</span>
              <Icon name="chevron-down" size={16} />
            </summary>
            <ul className="fee-list">
              {s.fees.map((f) => (
                <li key={f.label}>
                  <div className="fee-row">
                    <span>{f.label}</span>
                    <span className={`fee-amount tone-${tagTone(f.tag)}`}>
                      {f.amount ?? f.tag}
                      {f.amount && <em> · {f.tag}</em>}
                    </span>
                  </div>
                  {f.note && <p>{f.note}</p>}
                </li>
              ))}
            </ul>
            {s.feesNeedConfirmation && <p className="details-foot">Supplied amounts need confirmation at the office.</p>}
          </details>
        )}

        <details open={intent === "steps"}>
          <summary>
            How to apply <span className="summary-count">{s.steps.length} steps</span>
            <Icon name="chevron-down" size={16} />
          </summary>
          <ol className="steps-list">
            {s.steps.map((step, i) => (
              <li key={i}>
                <span className="step-num">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </details>

        {(s.processing.counter || s.processing.release || s.processing.note) && (
          <details open={intent === "time"}>
            <summary>
              Processing details
              <Icon name="chevron-down" size={16} />
            </summary>
            <dl className="proc-list">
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
          <details className="details-warn">
            <summary>
              Still to verify <span className="summary-count">{s.toVerify.length}</span>
              <Icon name="chevron-down" size={16} />
            </summary>
            <ul className="verify-list">
              {s.toVerify.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <div className="answer-source">
        <span>
          Source: {sources[0]?.title}
          {sources.length > 1 && (
            <span className="source-more" title={sources.slice(1).map((x) => x.title).join("\n")}>
              {" "}
              +{sources.length - 1} more
            </span>
          )}{" "}
          ({SOURCE_STATUS[sources[0]?.status] ?? "Listed"}) · {verifiedWord} {formatDate(s.lastChecked)}
        </span>
        {s.verifiedByAdmin && <span className="admin-verified">Re-verified by GovPath admin</span>}
      </div>

      <div className="answer-actions">
        {isOnline ? (
          <a className="btn-primary" href={s.link ?? office?.link ?? "#"} target="_blank" rel="noreferrer">
            Open official portal <Icon name="external" size={15} />
          </a>
        ) : (
          <button type="button" className="btn-primary" onClick={onRoute} disabled={needsBarangay || routing}>
            {routing ? <Spinner /> : null}
            {needsBarangay ? "Pick your barangay to route" : routing ? "Finding route…" : "Route to this office"}
          </button>
        )}
        <button type="button" className={`btn-ghost ${saved ? "is-saved" : ""}`} onClick={onSave} disabled={saving}>
          {saving ? <Spinner /> : <Icon name={saved ? "bookmark-check" : "bookmark"} size={16} />}
          {saved ? "Saved to checklist" : "Save to checklist"}
        </button>
        {s.link && !isOnline && (
          <a className="btn-text" href={s.link} target="_blank" rel="noreferrer">
            Official page <Icon name="external" size={14} />
          </a>
        )}
      </div>

      {nearby.length > 0 && (
        <section className="provider-suggest" aria-label="Suggested providers">
          <h4>Get these first · nearest to {originLabel}</h4>
          {nearby.map((g) =>
            g.items.length === 0 ? null : (
              <div key={g.kind}>
                <div className="provider-kind">{NEED_LABEL[g.kind]}</div>
                <ul>
                  {g.items.map(({ o, d }) => (
                    <li key={o.id}>
                      <button type="button" onClick={() => onProvider(o)}>
                        <span className="provider-name">{o.name}</span>
                        <span className="provider-addr">{o.address}</span>
                        <span className="provider-dist">{formatDistance(d)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )}
          <p className="provider-note">Pins are approximate. Confirm accreditation and fees with the provider or LTO first.</p>
        </section>
      )}

      {s.providers && (
        <button type="button" className="provider-cta" onClick={onShowProviders}>
          <Icon name="layers" size={16} />
          <span>
            <strong>Need a TDC, PDC or medical certificate first?</strong> Show driving schools and clinics on the map
          </span>
          <Icon name="chevron" size={16} />
        </button>
      )}

      {alternatives.length > 0 && (
        <div className="alternatives">
          <span>Did you mean</span>
          {alternatives.map((a) => (
            <button key={a.id} type="button" className="chip" onClick={() => onAsk(a.id)}>
              {a.title}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
