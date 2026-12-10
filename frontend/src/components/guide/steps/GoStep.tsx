import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, Spinner } from "../../Icon";
import { formatDistance, formatDuration, hasPin } from "../../../lib/format";
import type { Office, RouteResult, TravelMode } from "../../../lib/types";
import type { AnswerData } from "../../AnswerCard";
import { guideOffice, isOnline } from "../types";
import { BarangayPicker } from "../../BarangayPicker";
import { useGuideText, type GuideText } from "../text";

const MODES: Array<{ mode: TravelMode; label: keyof GuideText; icon: string }> = [
  { mode: "car", label: "car", icon: "car" },
  { mode: "foot", label: "walk", icon: "walk" },
  { mode: "commute", label: "jeepney", icon: "bus" },
];
const BY: Record<TravelMode, keyof GuideText> = { car: "byCar", foot: "onFoot", commute: "byJeepney" };

interface Props {
  data: AnswerData;
  /** every Mandatory requirement is ticked; the route stays locked until then */
  done: boolean;
  route: RouteResult | null;
  routing: boolean;
  mode: TravelMode;
  onMode: (m: TravelMode) => void;
  onRoute: () => void;
  /** the map, drawn by the page that owns the route */
  map: ReactNode;
  /** directions in Google Maps once a route exists */
  mapsUrl: string | null;
  /** go back to the "What to bring" step */
  onToList: () => void;
  halls: Office[];
  districts: string[];
  onBarangay: (hall: Office) => void;
}

/** Step 4: get to the office with GovPath's map, or apply on the portal for online services. */
export function GoStep({ data, done, route, routing, mode, onMode, onRoute, map, mapsUrl, onToList, halls, districts, onBarangay }: Props) {
  const g = useGuideText();
  const [lockedTap, setLockedTap] = useState(0);
  const [changing, setChanging] = useState(false);
  const goRef = useRef<HTMLDivElement>(null);
  // once the route is drawn, bring the map back into view
  useEffect(() => {
    if (route) goRef.current?.closest(".guide-stage")?.scrollTo({ top: 0, behavior: "smooth" });
  }, [route]);
  const s = data.service;
  const office = guideOffice(data);

  if (isOnline(data)) {
    const link = s.link ?? data.office?.link;
    return (
      <>
        <div className="guide-place">
          <Icon name="globe" size={18} />
          <div>
            <strong>{data.office?.name ?? s.officeLabel}</strong>
            <span>{g.onlineOnly}</span>
          </div>
        </div>
        {link && (
          <a className="ask-tint guide-wide" href={link} target="_blank" rel="noreferrer">
            {g.openPortal} <Icon name="external" size={16} />
          </a>
        )}
      </>
    );
  }

  const isBarangay = s.officeId === "barangay";
  const needsBarangay = isBarangay && !data.barangay;
  // a barangay picked by mistake can be swapped here; the old route clears with it
  const place = (
    <>
      <Place g={g} office={office} fallback={s.officeLabel} onChange={isBarangay ? () => setChanging((c) => !c) : undefined} changing={changing} />
      {isBarangay && changing && (
        <div className="guide-brgy-change">
          <BarangayPicker
            halls={halls}
            districts={districts}
            value={data.barangay ?? null}
            defaultOpen
            onPick={(hall) => {
              setChanging(false);
              if (hall.id !== data.barangay?.id) onBarangay(hall);
            }}
          />
        </div>
      )}
    </>
  );
  if (needsBarangay) {
    return (
      <div className="guide-brgy">
        <label htmlFor={`guide-brgy-${s.id}`}>{g.whichBarangay}</label>
        <p className="guide-source">{g.ownHall}</p>
        <BarangayPicker id={`guide-brgy-${s.id}`} halls={halls} districts={districts} value={null} onPick={onBarangay} />
      </div>
    );
  }

  if (!hasPin(office)) {
    return (
      <>
        {place}
        <p className="guide-plain">
          <Icon name="info" size={16} />
          {g.noPin}
        </p>
        <p className="guide-source">{g.tapImHere}</p>
      </>
    );
  }

  return (
    <div className="guide-go" ref={goRef}>
      <div className="guide-map map-wrap">{map}</div>

      <div className="guide-go-side">
        {place}

        <div className="guide-modes" role="group" aria-label={g.howGetting}>
          {MODES.map((m) => (
            <button key={m.mode} type="button" aria-pressed={mode === m.mode} onClick={() => onMode(m.mode)}>
              <Icon name={m.icon} size={17} /> {g[m.label]}
            </button>
          ))}
        </div>

        {route ? (
          <>
            <p className="guide-route" aria-live="polite">
              <Icon name="navigate" size={16} />
              {formatDistance(route.distance)} · {g.approx} {formatDuration(route.duration)} {g[BY[route.mode]]}
            </p>
            {mapsUrl && (
              <a className="ask-glass guide-wide" href={mapsUrl} target="_blank" rel="noreferrer">
                {g.googleMaps} <Icon name="external" size={16} />
              </a>
            )}
          </>
        ) : (
          <button
            type="button"
            className={`ask-tint guide-wide ${done ? "" : "is-locked"}`}
            aria-disabled={!done || undefined}
            disabled={routing}
            onClick={() => (done ? onRoute() : setLockedTap((n) => n + 1))}
          >
            {routing ? <Spinner /> : <Icon name={done ? "navigate" : "lock"} size={17} />}
            {routing ? g.finding : g.routeMe}
          </button>
        )}

        {!done && lockedTap > 0 && (
          <p key={lockedTap} className="guide-locked" role="alert">
            {g.tickBringFirst} <b>{g.bring}</b>{g.first}{" "}
            <button type="button" onClick={onToList}>
              {g.goToList}
            </button>
          </p>
        )}

        <p className="guide-source">{g.tapImHere}</p>
      </div>
    </div>
  );
}

interface PlaceProps {
  g: GuideText;
  office: Office | null;
  fallback: string;
  /** shown for barangay services, to pick a different hall */
  onChange?: () => void;
  changing?: boolean;
}

function Place({ g, office, fallback, onChange, changing }: PlaceProps) {
  return (
    <div className="guide-place">
      <Icon name="pin" size={18} />
      <div>
        <strong>{office?.name ?? fallback}</strong>
        {office?.address && <span>{office.address}</span>}
      </div>
      {onChange && (
        <button type="button" className="guide-place-change" aria-expanded={changing} onClick={onChange}>
          {changing ? g.cancel : g.change}
        </button>
      )}
    </div>
  );
}
