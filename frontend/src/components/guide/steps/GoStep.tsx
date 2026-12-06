import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, Spinner } from "../../Icon";
import { formatDistance, formatDuration, hasPin } from "../../../lib/format";
import type { Office, RouteResult, TravelMode } from "../../../lib/types";
import type { AnswerData } from "../../AnswerCard";
import { guideOffice, isOnline } from "../types";

const MODES: Array<{ mode: TravelMode; label: string; icon: string }> = [
  { mode: "car", label: "Car", icon: "car" },
  { mode: "foot", label: "Walk", icon: "walk" },
  { mode: "commute", label: "Jeepney", icon: "bus" },
];
const BY: Record<TravelMode, string> = { car: "by car", foot: "on foot", commute: "by jeepney" };

interface Props {
  data: AnswerData;
  /** every requirement is ticked; the route stays locked until then */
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

  const needsBarangay = s.officeId === "barangay" && !data.barangay;
  if (needsBarangay) {
    return (
      <div className="guide-brgy">
        <label htmlFor={`guide-brgy-${s.id}`}>Which barangay do you live in?</label>
        <p className="guide-source">GovPath will route you to your own barangay hall.</p>
        <div className="ans-select">
          <select
            id={`guide-brgy-${s.id}`}
            value=""
            onChange={(e) => {
              const hall = halls.find((h) => h.id === e.target.value);
              if (hall) onBarangay(hall);
            }}
          >
            <option value="" disabled>
              Choose your barangay…
            </option>
            {districts.map((d) => (
              <optgroup key={d} label={d}>
                {halls
                  .filter((h) => h.district === d)
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.shortName.replace(/^Brgy\. /, "")}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <Icon name="chevron-down" size={16} />
        </div>
      </div>
    );
  }

  if (!hasPin(office)) {
    return (
      <>
        <Place office={office} fallback={s.officeLabel} />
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
        <Place office={office} fallback={s.officeLabel} />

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
            Tick everything in <b>What to bring</b> first.{" "}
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

function Place({ office, fallback }: { office: Office | null; fallback: string }) {
  return (
    <div className="guide-place">
      <Icon name="pin" size={18} />
      <div>
        <strong>{office?.name ?? fallback}</strong>
        {office?.address && <span>{office.address}</span>}
      </div>
    </div>
  );
}
