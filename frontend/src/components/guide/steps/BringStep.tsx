import { Icon } from "../../Icon";
import { tagTone } from "../../../lib/format";
import { checklistDone, requiredProgress, type AnswerData } from "../../AnswerCard";

interface Props {
  data: AnswerData;
  ready: string[];
  onToggle: (label: string) => void;
  /** bumps when a locked route sends the resident back here, to pulse the open boxes */
  nudge: number;
  onAsk: (serviceId: string) => void;
}

/** Step 2: the requirements only, each ticked off as it is ready. Routing waits for all of them. */
export function BringStep({ data, ready, onToggle, nudge, onAsk }: Props) {
  const s = data.service;
  const have = new Set(ready);
  const done = checklistDone(s, ready);
  const req = requiredProgress(s, ready);
  const list = [...s.requirements].sort((a, b) => (a.level === b.level ? 0 : a.level === "Mandatory" ? -1 : 1));

  return (
    <>
      <ul key={nudge} className={`guide-reqs ${nudge > 0 ? "is-nudged" : ""}`}>
        {list.map((r) => {
          const on = have.has(r.label);
          return (
            <li key={r.label}>
              <button type="button" role="checkbox" aria-checked={on} className="guide-req" onClick={() => onToggle(r.label)}>
                <span className="guide-box" aria-hidden="true">
                  <Icon name="check" size={15} strokeWidth={3.2} />
                </span>
                <span>
                  <strong>{r.label}</strong>
                  <em className={`tone-${tagTone(r.level)}`}>{r.level}</em>
                </span>
              </button>
              {r.related && !on && (
                <button type="button" className="guide-related" onClick={() => onAsk(r.related!)}>
                  Don't have it yet? How to get this
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className={`guide-count ${done ? "is-done" : ""}`} aria-live="polite">
        {req.total === 0
          ? "None of these is required for everyone. Tick the ones that apply to you."
          : done
          ? "Required items ready. The route is unlocked."
          : `${req.have} of ${req.total} required ready.${req.total < list.length ? " Conditional items only apply to some people." : ""}`}
      </p>
    </>
  );
}
