import { Icon } from "../../Icon";
import type { AnswerData } from "../../AnswerCard";
import { useGuideText } from "../text";

/** Step 5: what happens once you are at the office, in order. */
export function OfficeStep({ data }: { data: AnswerData }) {
  const g = useGuideText();
  const s = data.service;
  return (
    <>
      <ol className="guide-how">
        {s.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      {s.headline.time && (
        <p className="guide-plain">
          <Icon name="clock" size={16} />
          {g.processingTime} <b>{s.headline.time}</b>
        </p>
      )}
      {s.toVerify[0] && (
        <p className="guide-warn">
          <Icon name="alert" size={16} />
          {s.toVerify[0]}
        </p>
      )}
    </>
  );
}
