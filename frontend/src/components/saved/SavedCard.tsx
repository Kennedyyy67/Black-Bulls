import { useId } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { checklistDone, requiredProgress } from "../AnswerCard";
import type { ChecklistItem, Office } from "../../lib/types";

interface Props {
  item: ChecklistItem;
  /** the resident's barangay hall, when the service is done there */
  hall: Office | null;
  open: boolean;
  onOpen: () => void;
  onToggle: (label: string) => void;
  onRemove: () => void;
}

const RING = 2 * Math.PI * 22;

/** One saved checklist: a summary row with a progress ring that opens into what to bring and how to get it. */
export function SavedCard({ item, hall, open, onOpen, onToggle, onRemove }: Props) {
  const s = item.service;
  const { have, total } = requiredProgress(s, item.checked);
  const done = checklistDone(s, item.checked);
  // a barangay service saved before a barangay was picked has no hall yet
  const place = hall?.shortName ?? (s.officeId === "barangay" ? "Your barangay hall" : item.office?.shortName ?? s.officeLabel);
  const status = !total ? "Bring what applies to you" : done ? "Ready to go" : `${have} of ${total} required ready`;
  const bodyId = useId();
  // required items first, as on the answer card
  const reqs = [...s.requirements].sort((a, b) => (a.level === b.level ? 0 : a.level === "Mandatory" ? -1 : 1));

  return (
    <article className={`saved-card ${open ? "is-open" : ""}`}>
      <button type="button" className="saved-sum" aria-expanded={open} aria-controls={bodyId} onClick={onOpen}>
        <span className={`saved-ring ${done ? "is-done" : ""}`} aria-hidden="true">
          <svg width="52" height="52" viewBox="0 0 52 52">
            <circle className="bg" cx="26" cy="26" r="22" />
            <circle className="fg" cx="26" cy="26" r="22" strokeDasharray={RING} strokeDashoffset={RING * (1 - (total ? have / total : 1))} />
          </svg>
          <span>{done ? <Icon name="check" size={18} strokeWidth={3} /> : `${have}/${total}`}</span>
        </span>
        <span className="saved-sum-text">
          <strong>{s.shortTitle}</strong>
          <span>
            {place} · <em className={done ? "is-ok" : ""}>{status}</em>
          </span>
        </span>
        <Icon name="chevron-down" size={20} className="saved-chev" />
      </button>

      <div className="saved-body" id={bodyId} inert={!open}>
        <div>
          <div className="saved-inner">
            <h3>What to bring</h3>
            <ul className="saved-reqs">
              {reqs.map((r) => {
                const on = item.checked.includes(r.label);
                return (
                  <li key={r.label}>
                    <button type="button" role="checkbox" aria-checked={on} className="saved-tick" onClick={() => onToggle(r.label)}>
                      <span className="saved-box" aria-hidden="true">
                        <Icon name="check" size={15} strokeWidth={3.2} />
                      </span>
                      <span>
                        <strong>{r.label}</strong>
                        <em className={r.level === "Mandatory" ? "" : "is-cond"}>
                          {r.level === "Mandatory" ? "Required" : "Only if it applies to you"}
                        </em>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {s.steps.length > 0 && (
              <>
                <h3>How to get it</h3>
                <ol className="saved-steps">
                  {s.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </>
            )}

            <div className="saved-facts">
              <div>
                <small>Fee</small>
                <b>{s.headline.fee}</b>
              </div>
              <div>
                <small>Processing time</small>
                <b>{s.headline.time}</b>
              </div>
            </div>

            <div className="saved-acts">
              <Link to={`/ask?service=${encodeURIComponent(s.id)}`} className="saved-btn saved-btn-primary">
                <Icon name={done ? "navigate" : "chat"} size={17} /> {done ? "Open and route" : "Open in chat"}
              </Link>
              <button type="button" className="saved-btn saved-btn-ghost saved-remove" onClick={onRemove}>
                <Icon name="trash" size={17} /> Remove
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
