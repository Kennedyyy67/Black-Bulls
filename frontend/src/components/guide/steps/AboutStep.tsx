import { Icon } from "../../Icon";
import { formatDate } from "../../../lib/format";
import type { AnswerData } from "../../AnswerCard";
import { guideOffice, isOnline } from "../types";

/** Step 1: what the document is, what it costs, how long it takes, and where to get it. */
export function AboutStep({ data }: { data: AnswerData }) {
  const s = data.service;
  const office = guideOffice(data);
  const online = isOnline(data);
  const source = s.sources[0];

  return (
    <>
      <div className="guide-facts">
        <div>
          <small>Fee</small>
          <b>{s.headline.fee}</b>
        </div>
        <div>
          <small>Processing time</small>
          <b>{s.headline.time}</b>
        </div>
        <div className="is-wide">
          <small>Where</small>
          <b>{online ? "Online" : office?.name ?? s.officeLabel}</b>
          {!online && office?.address && <span>{office.address}</span>}
        </div>
      </div>
      <p className="guide-plain">
        <Icon name="info" size={16} />
        Next, GovPath goes through what to bring, the fee to prepare, getting there, and what happens at the office. One thing at a time.
      </p>
      {source && (
        <p className="guide-source">
          From {source.title}
          {source.checked ? ` · checked ${formatDate(source.checked)}` : ""}
        </p>
      )}
    </>
  );
}
