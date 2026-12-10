import { tagTone } from "../../../lib/format";
import type { AnswerData } from "../../AnswerCard";
import { useGuideText } from "../text";
import { useTagText } from "../../answerText";

interface Props {
  data: AnswerData;
  /** label of the chosen fee; the first option when none is chosen yet */
  fee: string | undefined;
  onFee: (label: string) => void;
}

/** Step 3: pick how you'll get it, and see the amount to set aside. */
export function FeesStep({ data, fee, onFee }: Props) {
  const g = useGuideText();
  const tag = useTagText();
  const s = data.service;
  if (s.fees.length === 0) return <p className="guide-plain">{g.noFee}</p>;

  const chosen = s.fees.find((f) => f.label === fee) ?? s.fees[0];
  // a "+" headline ("₱130 + e-payment fee") means the fees add up, so there is nothing to pick between
  const adds = s.headline.fee.includes("+");
  const Row = adds ? "div" : "button";

  return (
    <>
      <div className="guide-fees" role={adds ? "list" : "radiogroup"} aria-label={g.feeOptions}>
        {s.fees.map((f) => (
          <Row key={f.label} className="guide-fee" {...(adds ? { role: "listitem" } : { type: "button" as const, role: "radio", "aria-checked": f === chosen, onClick: () => onFee(f.label) })}>
            {!adds && <span className="guide-radio" aria-hidden="true" />}
            <span className="guide-fee-text">
              <strong>{f.label}</strong>
              {f.note && <span>{f.note}</span>}
            </span>
            <span className={`guide-fee-amt tone-${tagTone(f.tag)}`}>{f.amount ?? tag[f.tag]}</span>
          </Row>
        ))}
      </div>
      <div className="guide-total" aria-live="polite">
        <span>{g.prepare}</span>
        <b key={chosen.label}>{adds ? s.headline.fee : chosen.amount ?? tag[chosen.tag]}</b>
      </div>
      {s.feesNeedConfirmation && <p className="guide-source">{g.feesConfirm}</p>}
    </>
  );
}
