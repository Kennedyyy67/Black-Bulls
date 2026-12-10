import { Icon } from "../Icon";
import type { AnswerData } from "../AnswerCard";
import { GUIDE_DONE, GUIDE_STEPS, isOnline, stepLabel, type GuideProgress } from "./types";
import { useGuideText } from "./text";
import { fill } from "../../lib/i18n";
import { useRecordText } from "../../lib/recordText";

interface Props {
  data: AnswerData;
  progress: GuideProgress;
  onContinue: () => void;
  onShowFull: () => void;
}

/** Sits in the chat while the guide is closed: where the resident is, and a way back in. */
export function GuideResume({ data, progress, onContinue, onShowFull }: Props) {
  const g = useGuideText();
  const rt = useRecordText();
  const finished = progress.step >= GUIDE_DONE;
  const step = Math.min(progress.step, GUIDE_DONE);
  const pct = finished ? 100 : (step / GUIDE_STEPS.length) * 100;

  return (
    <div className={`guide-resume ${finished ? "is-done" : ""}`}>
      <div className="guide-resume-head">
        <strong>{rt(data.service.title)}</strong>
        <span>
          {finished ? (
            <>
              <Icon name="check" size={14} strokeWidth={3} /> {g.allStepsDone}
            </>
          ) : (
            `${fill(g.stepOf, { n: step + 1, total: GUIDE_STEPS.length })} · ${stepLabel(GUIDE_STEPS[step].key, isOnline(data), g)}`
          )}
        </span>
      </div>
      <div className="guide-resume-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={g.guideProgress}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="guide-resume-actions">
        <button type="button" className="ask-tint" onClick={onContinue}>
          {finished ? g.lookAgain : step === 0 ? g.start : g.continueWhere}
        </button>
        <button type="button" className="ans-onmap is-link" onClick={onShowFull}>
          {g.showFull}
        </button>
      </div>
    </div>
  );
}
