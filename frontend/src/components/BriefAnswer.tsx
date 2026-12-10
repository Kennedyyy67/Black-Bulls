import { useMemo, useState } from "react";
import { Icon } from "./Icon";
import { BarangayPicker } from "./BarangayPicker";
import { hasPin, tagTone } from "../lib/format";
import type { Intent, Office } from "../lib/types";
import type { AnswerData } from "./AnswerCard";
import { fill, replyText, type ReplyText } from "../lib/chatStrings";
import type { Language } from "../lib/types";
import { tagText } from "./answerText";
import { localizeService } from "../lib/recordText";
import "../styles/brief.css";

/** Questions about one fact get only that fact; anything broader still gets the full answer. */
export const BRIEF_INTENTS: ReadonlySet<Intent> = new Set(["fee", "time", "where", "requirements", "steps"]);

const processingKind = (r: ReplyText) => ({ published: r.published, supplied: r.supplied, none: r.unpublished });

interface Props {
  /** the answer's language: the card's own words follow it */
  language: Language;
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
export function BriefAnswer({ language, data, mapOpen, active, onShowMap, barangayHalls, districts, onBarangay, onGuide, onFull }: Props) {
  const [nextOpen, setNextOpen] = useState(true);
  const r = replyText(language);
  const tag = tagText(language);
  const { office, intent } = data;
  const s = useMemo(() => localizeService(data.service, language), [data.service, language]);
  const kind = (intent === "general" ? "requirements" : intent) as Exclude<Intent, "general">;
  const isBarangay = s.officeId === "barangay";
  const isOnline = office?.kind === "online";
  const place = isBarangay ? data.barangay : office;
  const placeName = isBarangay ? (data.barangay?.name ?? r.yourHall) : (office?.name ?? s.officeLabel);

  return (
    <article className="brief" aria-label={`${r[kind]}: ${s.title}`}>
      <header className="brief-head">
        <small>{r[kind]}</small>
        <h3>{s.title}</h3>
      </header>

      {kind === "fee" &&
        (s.fees.length > 1 || s.fees.some((f) => f.note) ? (
          <ul className="brief-fees">
            {s.fees.map((f) => (
              <li key={f.label}>
                <div>
                  <span>{f.shown ?? f.label}</span>
                  <b className={`tone-${tagTone(f.tag)}`}>{f.amount ?? tag[f.tag]}</b>
                </div>
                {(f.amount || f.note) && (
                  <p>
                    {f.amount && <em>{tag[f.tag]}</em>}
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
            {s.fees[0] && <em>{tag[s.fees[0].tag]}</em>}
          </p>
        ))}
      {kind === "fee" && s.feesNeedConfirmation && <p className="brief-note">{r.confirmFees}</p>}

      {kind === "time" && (
        <>
          <p className="brief-big">
            {s.headline.time}
            <em>{processingKind(r)[s.processing.kind]}</em>
          </p>
          {(s.processing.counter || s.processing.release || s.processing.note) && (
            <dl className="brief-dl">
              {s.processing.counter && (
                <div>
                  <dt>{s.processing.kind === "published" ? r.serviceStandard : r.counterOnline}</dt>
                  <dd>{s.processing.counter}</dd>
                </div>
              )}
              {s.processing.release && (
                <div>
                  <dt>{r.release}</dt>
                  <dd>{s.processing.release}</dd>
                </div>
              )}
              {s.processing.note && (
                <div>
                  <dt>{s.processing.kind === "published" ? r.exception : r.note}</dt>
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
              <span>{isOnline ? r.online : place ? `${place.address}${place.phone ? ` · ${place.phone}` : ""}` : s.officeLabel}</span>
            </div>
            {hasPin(place) &&
              (active && mapOpen ? (
                <span className="brief-onmap">{r.onMap}</span>
              ) : (
                <button type="button" className="ask-glass" onClick={onShowMap}>
                  <Icon name="map" size={15} /> {r.showMap}
                </button>
              ))}
          </div>
          {isBarangay && (
            <div className="brief-brgy">
              <label htmlFor={`brief-brgy-${s.id}`}>{data.barangay ? r.yourBarangay : r.whichBarangay}</label>
              <BarangayPicker
                id={`brief-brgy-${s.id}`}
                halls={barangayHalls}
                districts={districts}
                value={data.barangay ?? null}
                onPick={onBarangay}
                placeholder={fill(r.chooseFrom, { n: barangayHalls.length })}
              />
            </div>
          )}
        </>
      )}

      {kind === "requirements" && (
        <ul className="brief-reqs">
          {s.requirements.map((r) => (
            <li key={r.label}>{r.shown ?? r.label}</li>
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
        <aside className="brief-next" aria-label={r.nextStep}>
          <span className="brief-next-ic" aria-hidden="true">
            <Icon name="sparkle" size={17} />
          </span>
          <div className="brief-next-text">
            <strong>{fill(r.planning, { name: s.shortTitle })}</strong>
            <span>{r.planningLead}</span>
          </div>
          <div className="brief-next-acts">
            <button type="button" className="ask-tint" onClick={onGuide}>
              {r.guideMe}
            </button>
            <button type="button" className="ask-glass" onClick={onFull}>
              {r.seeEverything}
            </button>
            <button type="button" className="brief-next-x" onClick={() => setNextOpen(false)} aria-label={r.notNow}>
              <Icon name="x" size={16} />
            </button>
          </div>
        </aside>
      ) : (
        <button type="button" className="brief-more" onClick={onFull}>
          {fill(r.fullChecklist, { name: s.shortTitle })} <Icon name="chevron" size={15} />
        </button>
      )}
    </article>
  );
}
