import { useMemo } from "react";
import { Icon, Spinner } from "./Icon";
import { BarangayPicker } from "./BarangayPicker";
import { formatDate, formatDistance, hasPin, ILOILO_CENTER, tagTone } from "../lib/format";
import { suggestProviders } from "../lib/providers";
import { fill } from "../lib/i18n";
import { useAnswerText, useTagText } from "./answerText";
import { useToast } from "../lib/toast";
import type { Intent, Office, Service } from "../lib/types";
import { useLocalService, useRecordText } from "../lib/recordText";

export interface AnswerData {
  service: Service;
  office: Office | null;
  barangay: Office | null;
  intent: Intent;
  alternatives: Array<{ id: string; title: string }>;
}

/**
 * How many items on "What to bring" are ticked. For now every item counts as required, so the
 * Mandatory / Conditional levels from the reference are not used to let anything through.
 */
export function requiredProgress(service: Service, ready: readonly string[] | undefined): { have: number; total: number } {
  const ticked = new Set(ready ?? []);
  const required = service.requirements;
  return { have: required.filter((r) => ticked.has(r.label)).length, total: required.length };
}

/** Every item on "What to bring" is ticked, which unlocks the route and the rest of the guide. */
export function checklistDone(service: Service, ready: readonly string[] | undefined): boolean {
  const { have, total } = requiredProgress(service, ready);
  return have === total;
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
  const a = useAnswerText();
  const tag = useTagText();
  const SOURCE_STATUS: Record<string, string> = { verified: a.verified, "to-check": a.toCheck, related: a.related, "office-only": a.officeOnly };
  const NEED: Record<string, string> = { "driving-school": a.schools, clinic: a.clinics };
  const { office, intent, alternatives } = data;
  const s = useLocalService(data.service);
  const rt = useRecordText();
  const isBarangay = s.officeId === "barangay";
  const isOnline = office?.kind === "online";
  const needsBarangay = isBarangay && !data.barangay;
  const ready = new Set(readyList);
  const done = checklistDone(s, readyList);
  const req = requiredProgress(s, readyList);

  const origin: [number, number] = providerFrom?.point ?? (hasPin(office) ? [office.lat, office.lng] : ILOILO_CENTER);
  const originLabel = providerFrom?.label ?? office?.shortName ?? a.theLto;
  const nearby = useMemo(
    () => suggestProviders(s.id, providers, origin),
    [s.id, providers, origin[0], origin[1]], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const mandatoryFirst = s.requirements;
  const feeDetail = s.fees.length > 1 || s.fees.some((f) => f.note);
  const officeName = isBarangay && data.barangay ? data.barangay.name : office?.name ?? s.officeLabel;

  const toggle = onToggle;

  const copy = async () => {
    const text = [
      s.title,
      `${a.copyFee}: ${s.headline.fee} · ${a.copyProcessing}: ${s.headline.time}`,
      `${a.copyWhere}: ${officeName}${office?.address ? `, ${office.address}` : ""}`,
      "",
      `${a.bring}:`,
      ...mandatoryFirst.map((r) => `• ${r.shown ?? r.label}`),
      "",
      `${a.copySource}: ${s.sources[0]?.title ?? "GovPath reference"}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast(a.copied, "ok");
    } catch {
      toast(a.copyFailed, "error");
    }
  };

  return (
    <article
      className={`ans ${active ? "is-active" : ""}`}
      aria-label={fill(a.answer, { title: s.title })}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button, a, select, summary, input, label")) onFocus();
      }}
    >
      <header className="ans-title">
        <h3>{s.title}</h3>
        {hasPin(data.barangay ?? office) &&
          (active && mapOpen ? (
            <span className="ans-onmap">{a.onMap}</span>
          ) : (
            <button type="button" className="ans-onmap is-link" onClick={onShowMap}>
              {a.showMap}
            </button>
          ))}
      </header>

      <div className="ans-office">
        <Icon name={isOnline ? "globe" : "pin"} size={16} />
        <div>
          <strong>{officeName}</strong>
          <span>{isOnline ? a.online : office ? `${office.address}${office.phone ? ` · ${office.phone}` : ""}` : s.officeLabel}</span>
        </div>
      </div>

      {isBarangay && (
        <div className={`ans-brgy ${needsBarangay ? "is-needed" : ""}`}>
          <label htmlFor={`brgy-${s.id}`}>{needsBarangay ? a.whichBarangay : a.yourBarangay}</label>
          <BarangayPicker
            id={`brgy-${s.id}`}
            halls={barangayHalls}
            districts={districts}
            value={data.barangay ?? null}
            onPick={onBarangay}
            placeholder={fill(a.chooseFrom, { n: barangayHalls.length })}
          />
        </div>
      )}

      <div className="ans-facts">
        <div>
          <small>{a.fee}</small>
          <b>{s.headline.fee}</b>
        </div>
        <div>
          <small>{a.time}</small>
          <b>{s.headline.time}</b>
          <em>
            {s.processing.kind === "published"
              ? a.published
              : s.processing.kind === "supplied"
                ? a.supplied
                : a.unpublished}
          </em>
        </div>
      </div>

      <section className="ans-bring" aria-label={a.bring}>
        <p className="ans-sub">
          {a.bring}
          <small className={done ? "is-done" : ""}>
            {req.total === 0 ? a.nothingListed : done ? a.allReady : fill(a.someReady, { have: req.have, total: req.total })}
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
                  <span className="ans-req">{r.shown ?? r.label}</span>
                </button>
                {r.related && (
                  <button type="button" className="ans-related" onClick={() => onAsk(r.related!)}>
                    {a.howToGet}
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
              {a.feeBreakdown} <span className="ans-count">{s.fees.length}</span>
              <Icon name="chevron-down" size={16} />
            </summary>
            <ul className="ans-fees">
              {s.fees.map((f) => (
                <li key={f.label}>
                  <div>
                    <span>{f.shown ?? f.label}</span>
                    <span className={`ans-fee tone-${tagTone(f.tag)}`}>
                      {f.amount ?? tag[f.tag]}
                      {f.amount && <em> · {tag[f.tag]}</em>}
                    </span>
                  </div>
                  {f.note && <p>{f.note}</p>}
                </li>
              ))}
            </ul>
            {s.feesNeedConfirmation && <p className="ans-foot-note">{a.confirmFees}</p>}
          </details>
        )}

        <details open={intent === "steps"}>
          <summary>
            {a.howToApply} <span className="ans-count">{fill(a.nSteps, { n: s.steps.length })}</span>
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
              {a.processingDetails}
              <Icon name="chevron-down" size={16} />
            </summary>
            <dl className="ans-proc">
              {s.processing.counter && (
                <>
                  <dt>{s.processing.kind === "published" ? a.serviceStandard : a.counterOnline}</dt>
                  <dd>{s.processing.counter}</dd>
                </>
              )}
              {s.processing.release && (
                <>
                  <dt>{a.release}</dt>
                  <dd>{s.processing.release}</dd>
                </>
              )}
              {s.processing.note && (
                <>
                  <dt>{s.processing.kind === "published" ? a.exception : a.note}</dt>
                  <dd>{s.processing.note}</dd>
                </>
              )}
            </dl>
          </details>
        )}

        {s.toVerify.length > 0 && (
          <details className="is-warn">
            <summary>
              {a.toVerify} <span className="ans-count">{s.toVerify.length}</span>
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
        <button type="button" className="ask-icon" onClick={() => void copy()} aria-label={a.copy} title={a.copy}>
          <Icon name="copy" size={16} />
        </button>
        {s.link && !isOnline && (
          <a className="ask-icon" href={s.link} target="_blank" rel="noreferrer" aria-label={a.officialPage} title={a.officialPage}>
            <Icon name="external" size={16} />
          </a>
        )}
        <span className="ans-spacer" />
        {onGuide && (
          <button type="button" className="ask-glass" onClick={onGuide}>
            <Icon name="list" size={16} /> {a.stepByStep}
          </button>
        )}
        <button type="button" className={`ask-glass ${saved ? "is-on" : ""}`} onClick={onSave} disabled={saving}>
          {saving ? <Spinner /> : <Icon name={saved ? "bookmark-check" : "bookmark"} size={16} />}
          {saved ? a.saved : a.save}
        </button>
        {isOnline ? (
          <a className="ask-tint" href={s.link ?? office?.link ?? "#"} target="_blank" rel="noreferrer">
            {a.openPortal} <Icon name="external" size={15} />
          </a>
        ) : (
          <button
            type="button"
            className={`ask-tint ${!done && !needsBarangay ? "is-locked" : ""}`}
            onClick={done ? onRoute : onLocked}
            disabled={needsBarangay || routing}
            aria-disabled={!done || undefined}
            title={done ? undefined : a.tickFirst}
          >
            {routing ? <Spinner /> : <Icon name={done || needsBarangay ? "navigate" : "lock"} size={15} />}
            {needsBarangay ? a.pickBarangay : routing ? a.finding : a.routeMe}
          </button>
        )}
      </div>

      {nearby.length > 0 && (
        <section className="ans-providers" aria-label={a.providers}>
          <p className="ans-sub">{a.getFirst} <small>{fill(a.nearestTo, { place: originLabel })}</small></p>
          {nearby.map((g) =>
            g.items.length === 0 ? null : (
              <div key={g.kind}>
                <div className="ans-provider-kind">{NEED[g.kind]}</div>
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
          <p className="ans-foot-note">{a.pinsApprox}</p>
        </section>
      )}

      {s.providers && (
        <button type="button" className="ans-provider-cta" onClick={onShowProviders}>
          <span>
            <strong>{a.needFirst}</strong>
            {a.showProviders}
          </span>
          <Icon name="chevron" size={16} />
        </button>
      )}

      {alternatives.length > 0 && (
        <div className="ans-alts">
          <span>{a.didYouMean}</span>
          {alternatives.map((alt) => (
            <button key={alt.id} type="button" className="ask-glass" onClick={() => onAsk(alt.id)}>
              {rt(alt.title)}
            </button>
          ))}
        </div>
      )}

      <footer className="ans-cites">
        <h4>{a.sources}</h4>
        <ol>
          {s.sources.map((src) => (
            <li key={src.title}>
              <span>{src.title}</span>
              <span className="ans-cite-meta">
                <span className={`ans-cite-status is-${src.status}`}>{SOURCE_STATUS[src.status] ?? a.listed}</span>
                {src.checked ? ` · ${fill(a.checked, { date: formatDate(src.checked) })}` : ""}
              </span>
            </li>
          ))}
        </ol>
        {s.verifiedByAdmin && (
          <p className="ans-admin">
            <Icon name="shield" size={14} /> {fill(a.reverified, { date: formatDate(s.verifiedByAdmin.date) })}
          </p>
        )}
      </footer>
    </article>
  );
}
