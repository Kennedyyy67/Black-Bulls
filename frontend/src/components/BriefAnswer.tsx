import { useState } from "react";
import { Icon } from "./Icon";
import { BarangayPicker } from "./BarangayPicker";
import { hasPin, tagTone } from "../lib/format";
import type { Intent, Office } from "../lib/types";
import type { AnswerData } from "./AnswerCard";
import "../styles/brief.css";

/** Questions about one fact get only that fact; anything broader still gets the full answer. */
export const BRIEF_INTENTS: ReadonlySet<Intent> = new Set(["fee", "time", "where", "requirements", "steps"]);

const LABEL: Record<Exclude<Intent, "general">, string> = {
  fee: "Fee",
  time: "Processing time",
  where: "Where to go",
  requirements: "What to bring",
  steps: "How to apply",
};

const PROCESSING_KIND = { published: "Published service standard", supplied: "Supplied estimate", none: "Time not published" } as const;

interface Props {
  data: AnswerData;
  mapOpen: boolean;
  active: boolean;
  onShowMap: () => void;
  barangayHalls: Office[];
  districts: string[];
  onBarangay: (hall: Office) => void;
  /** carry on to getting the document: the step-by-step guide, or everything on one card */
  onGuide: () => void;
  onFull: () => void;
}

/** Answers just what was asked, then offers to walk the resident through getting the document. */
export function BriefAnswer({ data, mapOpen, active, onShowMap, barangayHalls, districts, onBarangay, onGuide, onFull }: Props) {
  const [nextOpen, setNextOpen] = useState(true);
  const { service: s, office, intent } = data;
  const kind = (intent === "general" ? "requirements" : intent) as Exclude<Intent, "general">;
  const isBarangay = s.officeId === "barangay";
  const isOnline = office?.kind === "online";
  const place = isBarangay ? data.barangay : office;
  const placeName = isBarangay ? (data.barangay?.name ?? "Your barangay hall") : (office?.name ?? s.officeLabel);
  const mandatoryFirst = [...s.requirements].sort((a, b) => (a.level === b.level ? 0 : a.level === "Mandatory" ? -1 : 1));

  return (
    <article className="brief" aria-label={`${LABEL[kind]}: ${s.title}`}>
      <header className="brief-head">
        <small>{LABEL[kind]}</small>
        <h3>{s.title}</h3>
      </header>

      {kind === "fee" &&
        (s.fees.length > 1 || s.fees.some((f) => f.note) ? (
          <ul className="brief-fees">
            {s.fees.map((f) => (
              <li key={f.label}>
                <div>
                  <span>{f.label}</span>
                  <b className={`tone-${tagTone(f.tag)}`}>{f.amount ?? f.tag}</b>
                </div>
                {(f.amount || f.note) && (
                  <p>
                    {f.amount && <em>{f.tag}</em>}
                    {f.amount && f.note && " · "}
                    {f.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="brief-big">
            {s.headline.fee}
            {s.fees[0] && <em>{s.fees[0].tag}</em>}
          </p>
        ))}
      {kind === "fee" && s.feesNeedConfirmation && <p className="brief-note">Supplied amounts need confirmation at the office.</p>}

      {kind === "time" && (
        <>
          <p className="brief-big">
            {s.headline.time}
            <em>{PROCESSING_KIND[s.processing.kind]}</em>
          </p>
          {(s.processing.counter || s.processing.release || s.processing.note) && (
            <dl className="brief-dl">
              {s.processing.counter && (
                <div>
                  <dt>{s.processing.kind === "published" ? "Service standard" : "Counter / online"}</dt>
                  <dd>{s.processing.counter}</dd>
                </div>
              )}
              {s.processing.release && (
                <div>
                  <dt>End-to-end release</dt>
                  <dd>{s.processing.release}</dd>
                </div>
              )}
              {s.processing.note && (
                <div>
                  <dt>{s.processing.kind === "published" ? "Exception" : "Note"}</dt>
                  <dd>{s.processing.note}</dd>
                </div>
              )}
            </dl>
          )}
        </>
      )}

      {kind === "where" && (
        <>
          <div className="brief-place">
            <Icon name={isOnline ? "globe" : "pin"} size={18} />
            <div>
              <strong>{placeName}</strong>
              <span>{isOnline ? "Online service. No office visit needed." : place ? `${place.address}${place.phone ? ` · ${place.phone}` : ""}` : s.officeLabel}</span>
            </div>
            {hasPin(place) &&
              (active && mapOpen ? (
                <span className="brief-onmap">On the map</span>
              ) : (
                <button type="button" className="ask-glass" onClick={onShowMap}>
                  <Icon name="map" size={15} /> Show on map
                </button>
              ))}
          </div>
          {isBarangay && (
            <div className="brief-brgy">
              <label htmlFor={`brief-brgy-${s.id}`}>{data.barangay ? "Your barangay" : "Which barangay do you live in?"}</label>
              <BarangayPicker
                id={`brief-brgy-${s.id}`}
                halls={barangayHalls}
                districts={districts}
                value={data.barangay ?? null}
                onPick={onBarangay}
                placeholder={`Choose from ${barangayHalls.length} barangays…`}
              />
            </div>
          )}
        </>
      )}

      {kind === "requirements" && (
        <ul className="brief-reqs">
          {mandatoryFirst.map((r) => (
            <li key={r.label}>
              <span>{r.label}</span>
              <em className={`tone-${tagTone(r.level)}`}>{r.level}</em>
            </li>
          ))}
        </ul>
      )}

      {kind === "steps" && (
        <ol className="brief-steps">
          {s.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      )}

      {s.sources[0] && (
        <p className="brief-source">
          <Icon name="cited" size={14} /> {s.sources[0].title}
        </p>
      )}

      {nextOpen ? (
        <aside className="brief-next" aria-label="Next step">
          <span className="brief-next-ic" aria-hidden="true">
            <Icon name="sparkle" size={17} />
          </span>
          <div className="brief-next-text">
            <strong>Planning to get your {s.shortTitle}?</strong>
            <span>See what to bring, where to go, and track it until you're ready.</span>
          </div>
          <div className="brief-next-acts">
            <button type="button" className="ask-tint" onClick={onGuide}>
              Guide me step by step
            </button>
            <button type="button" className="ask-glass" onClick={onFull}>
              See everything
            </button>
            <button type="button" className="brief-next-x" onClick={() => setNextOpen(false)} aria-label="Not now">
              <Icon name="x" size={16} />
            </button>
          </div>
        </aside>
      ) : (
        <button type="button" className="brief-more" onClick={onFull}>
          See the full {s.shortTitle} checklist <Icon name="chevron" size={15} />
        </button>
      )}
    </article>
  );
}
