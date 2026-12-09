import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, Spinner } from "../../Icon";
import { formatDistance, formatDuration, hasPin } from "../../../lib/format";
import type { Office, RouteResult, TravelMode } from "../../../lib/types";
import type { AnswerData } from "../../AnswerCard";
import { guideOffice, isOnline } from "../types";
import { BarangayPicker } from "../../BarangayPicker";

const MODES: Array<{ mode: TravelMode; label: string; icon: string }> = [
  { mode: "car", label: "Car", icon: "car" },
  { mode: "foot", label: "Walk", icon: "walk" },
  { mode: "commute", label: "Jeepney", icon: "bus" },
];
const BY: Record<TravelMode, string> = { car: "by car", foot: "on foot", commute: "by jeepney" };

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
            <span>This one is done online. No office visit needed.</span>
          </div>
        </div>
        {link && (
          <a className="ask-tint guide-wide" href={link} target="_blank" rel="noreferrer">
            Open the official portal <Icon name="external" size={16} />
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
      <Place office={office} fallback={s.officeLabel} onChange={isBarangay ? () => setChanging((c) => !c) : undefined} changing={changing} />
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
        <label htmlFor={`guide-brgy-${s.id}`}>Which barangay do you live in?</label>
        <p className="guide-source">GovPath will route you to your own barangay hall.</p>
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
          This office has no map pin yet, so GovPath can't draw a route. Use the address above.
        </p>
        <p className="guide-source">When you get there, tap “I'm here” to see what to do at the office.</p>
      </>
    );
  }

  return (
    <div className="guide-go" ref={goRef}>
      <div className="guide-map map-wrap">{map}</div>

      <div className="guide-go-side">
        {place}

        <div className="guide-modes" role="group" aria-label="How are you getting there?">
          {MODES.map((m) => (
            <button key={m.mode} type="button" aria-pressed={mode === m.mode} onClick={() => onMode(m.mode)}>
              <Icon name={m.icon} size={17} /> {m.label}
            </button>
          ))}
        </div>

        {route ? (
          <>
            <p className="guide-route" aria-live="polite">
              <Icon name="navigate" size={16} />
              {formatDistance(route.distance)} · about {formatDuration(route.duration)} {BY[route.mode]}
            </p>
            {mapsUrl && (
              <a className="ask-glass guide-wide" href={mapsUrl} target="_blank" rel="noreferrer">
                Directions in Google Maps <Icon name="external" size={16} />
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
            {routing ? "Finding the best route…" : "Route me there"}
          </button>
        )}

        {!done && lockedTap > 0 && (
          <p key={lockedTap} className="guide-locked" role="alert">
            Tick the required items in <b>What to bring</b> first.{" "}
            <button type="button" onClick={onToList}>
              Go to the list
            </button>
          </p>
        )}

        <p className="guide-source">When you get there, tap “I'm here” to see what to do at the office.</p>
      </div>
    </div>
  );
}

interface PlaceProps {
  office: Office | null;
  fallback: string;
  /** shown for barangay services, to pick a different hall */
  onChange?: () => void;
  changing?: boolean;
}

function Place({ office, fallback, onChange, changing }: PlaceProps) {
  return (
    <div className="guide-place">
      <Icon name="pin" size={18} />
      <div>
        <strong>{office?.name ?? fallback}</strong>
        {office?.address && <span>{office.address}</span>}
      </div>
      {onChange && (
        <button type="button" className="guide-place-change" aria-expanded={changing} onClick={onChange}>
          {changing ? "Cancel" : "Change"}
        </button>
      )}
    </div>
  );
}
