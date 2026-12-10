import { Icon, Spinner } from "../../Icon";
import type { AnswerData } from "../../AnswerCard";
import { useGuideText } from "../text";
import { fill } from "../../../lib/i18n";

interface Props {
  data: AnswerData;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
}

/** The end of the guide: a calm confirmation, and a way to keep the progress. */
export function DoneStep({ data, saved, saving, onSave }: Props) {
  const g = useGuideText();
  return (
    <div className="guide-done">
      <span className="guide-done-ring" aria-hidden="true">
        <Icon name="check" size={30} strokeWidth={3} />
      </span>
      <p>{fill(g.doneText, { name: data.service.shortTitle })}</p>
      {saved ? (
        <span className="guide-chip">
          <Icon name="bookmark-check" size={15} /> {g.savedHistory}
        </span>
      ) : (
        <button type="button" className="ask-glass" onClick={onSave} disabled={saving}>
          {saving ? <Spinner /> : <Icon name="bookmark" size={16} />} {g.saveHistory}
        </button>
      )}
    </div>
  );
}
