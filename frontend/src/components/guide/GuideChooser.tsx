import { useId } from "react";
import { Icon } from "../Icon";
import { fill, replyText } from "../../lib/chatStrings";
import type { Language } from "../../lib/types";
import { GUIDE_STEPS } from "./types";

interface Props {
  language: Language;
  onGuide: () => void;
  onFull: () => void;
}

/** Asked once per answer: everything on one card, or one step at a time. */
export function GuideChooser({ language, onGuide, onFull }: Props) {
  const r = replyText(language);
  const questionId = useId(); // the chat can show one of these per answer
  return (
    <div className="guide-choose" role="group" aria-labelledby={questionId}>
      <p id={questionId}>{r.howSee}</p>
      <button type="button" className="guide-opt is-primary" onClick={onGuide}>
        <span className="guide-opt-ic" aria-hidden="true">
          <Icon name="list" size={20} />
        </span>
        <span>
          <strong>{r.guideMe}</strong>
          <span>{fill(r.guideSteps, { n: GUIDE_STEPS.length })}</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
      <button type="button" className="guide-opt" onClick={onFull}>
        <span className="guide-opt-ic" aria-hidden="true">
          <Icon name="doc" size={20} />
        </span>
        <span>
          <strong>{r.showFull}</strong>
          <span>{r.oneCard}</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
    </div>
  );
}
