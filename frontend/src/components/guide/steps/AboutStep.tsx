import { Icon } from "../../Icon";
import { formatDate } from "../../../lib/format";
import type { AnswerData } from "../../AnswerCard";
import { guideOffice, isOnline } from "../types";
import { useGuideText } from "../text";
import { fill } from "../../../lib/i18n";

/** Step 1: what the document is, what it costs, how long it takes, and where to get it. */
export function AboutStep({ data }: { data: AnswerData }) {
  const g = useGuideText();
  const s = data.service;
  const office = guideOffice(data);
  const online = isOnline(data);
  const source = s.sources[0];

  return (
    <>
      <div className="guide-facts">
        <div>
          <small>{g.fee}</small>
          <b>{s.headline.fee}</b>
        </div>
        <div>
          <small>{g.time}</small>
          <b>{s.headline.time}</b>
        </div>
        <div className="is-wide">
          <small>{g.where}</small>
          <b>{online ? g.online : office?.name ?? s.officeLabel}</b>
          {!online && office?.address && <span>{office.address}</span>}
        </div>
      </div>
      <p className="guide-plain">
        <Icon name="info" size={16} />
        {g.aboutNext}
      </p>
      {source && (
        <p className="guide-source">
          {fill(g.from, { source: source.title })}
          {source.checked ? ` · ${fill(g.checked, { date: formatDate(source.checked) })}` : ""}
        </p>
      )}
    </>
  );
}
