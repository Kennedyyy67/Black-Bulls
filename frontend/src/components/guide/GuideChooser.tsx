import { Icon } from "../Icon";
import { GUIDE_STEPS } from "./types";

interface Props {
  onGuide: () => void;
  onFull: () => void;
}

/** Asked once per answer: everything on one card, or one step at a time. */
export function GuideChooser({ onGuide, onFull }: Props) {
  return (
    <div className="guide-choose" role="group" aria-labelledby="guide-choose-q">
      <p id="guide-choose-q">How would you like to see it?</p>
      <button type="button" className="guide-opt is-primary" onClick={onGuide}>
        <span className="guide-opt-ic" aria-hidden="true">
          <Icon name="list" size={20} />
        </span>
        <span>
          <strong>Guide me step by step</strong>
          <span>{GUIDE_STEPS.length} short steps, one at a time</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
      <button type="button" className="guide-opt" onClick={onFull}>
        <span className="guide-opt-ic" aria-hidden="true">
          <Icon name="doc" size={20} />
        </span>
        <span>
          <strong>Show the full checklist</strong>
          <span>Everything on one card</span>
        </span>
        <Icon name="chevron" size={18} />
      </button>
    </div>
  );
}
