import { Icon, Spinner } from "../../Icon";
import type { AnswerData } from "../../AnswerCard";

interface Props {
  data: AnswerData;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
}

/** The end of the guide: a calm confirmation, and a way to keep the progress. */
export function DoneStep({ data, saved, saving, onSave }: Props) {
  return (
    <div className="guide-done">
      <span className="guide-done-ring" aria-hidden="true">
        <Icon name="check" size={30} strokeWidth={3} />
      </span>
      <p>You've gone through every step for your {data.service.shortTitle}. Good luck at the office.</p>
      {saved ? (
        <span className="guide-chip">
          <Icon name="bookmark-check" size={15} /> Saved to History
        </span>
      ) : (
        <button type="button" className="ask-glass" onClick={onSave} disabled={saving}>
          {saving ? <Spinner /> : <Icon name="bookmark" size={16} />} Save to History
        </button>
      )}
    </div>
  );
}
