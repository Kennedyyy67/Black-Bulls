import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../Icon";
import { checklistDone, type AnswerData } from "../AnswerCard";
import type { Office, RouteResult, TravelMode } from "../../lib/types";
import { useMapText } from "../mapText";
import { GUIDE_DONE, GUIDE_STEPS, guideOffice, isOnline, stepLabel, type GuideProgress, type GuideStepKey } from "./types";
import { AboutStep } from "./steps/AboutStep";
import { BringStep } from "./steps/BringStep";
import { FeesStep } from "./steps/FeesStep";
import { GoStep } from "./steps/GoStep";
import { OfficeStep } from "./steps/OfficeStep";
import { DoneStep } from "./steps/DoneStep";
import { useGuideText } from "./text";
import { fill } from "../../lib/i18n";
import "../../styles/guide.css";

export interface GuideSheetProps {
  open: boolean;
  data: AnswerData;
  ready: string[];
  progress: GuideProgress;
  onStep: (step: number) => void;
  onFee: (label: string) => void;
  onToggle: (label: string) => void;
  onAsk: (serviceId: string) => void;
  /** the route to this answer's office, once drawn */
  route: RouteResult | null;
  routing: boolean;
  mode: TravelMode;
  onMode: (m: TravelMode) => void;
  /** draw the route on the guide's map */
  onRoute: () => void;
  /** the map shown in the "Go there" step */
  map: ReactNode;
  mapsUrl: string | null;
  halls: Office[];
  districts: string[];
  onBarangay: (hall: Office) => void;
  saved: boolean;
  saving: boolean;
  onSave: () => void;
  onClose: () => void;
}

const BRING = GUIDE_STEPS.findIndex((g) => g.key === "bring");

const STEP_ICON: Record<GuideStepKey | "done", string> = {
  about: "info",
  bring: "list",
  fees: "doc",
  go: "pin",
  office: "flag",
  done: "check",
};

/**
 * Focus mode: one answer as a full-screen walk-through, one thing per screen,
 * with larger text and big buttons. Progress lives on the answer, so closing
 * the sheet (or leaving for the map) never loses the place.
 */
export function GuideSheet(props: GuideSheetProps) {
  const { open, data, ready, progress, onStep, onClose } = props;
  const g = useGuideText();
  const mt = useMapText();
  const s = data.service;
  const online = isOnline(data);
  const office = guideOffice(data);
  const step = Math.min(progress.step, GUIDE_DONE);
  const finished = step === GUIDE_DONE;
  const key = finished ? null : GUIDE_STEPS[step].key;
  const done = checklistDone(s, ready);
  // the required documents gate everything after "What to bring"
  const held = key === "bring" && !done;
  // a barangay service has no office to arrive at until the resident says which barangay is theirs
  const noHall = key === "go" && !online && s.officeId === "barangay" && !data.barangay;

  // slide forward or back depending on which way the resident moved
  const prevStep = useRef(step);
  const dir = step >= prevStep.current ? "is-fwd" : "is-back";
  useEffect(() => {
    prevStep.current = step;
  }, [step]);

  const [nudge, setNudge] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (open) headingRef.current?.focus({ preventScroll: true });
  }, [open, step]);

  const title = finished
    ? g.allSet
    : {
        about: s.title,
        bring: g.bring,
        fees: g.feesTitle,
        go: online ? g.applyOnline : fill(g.goTo, { place: office?.shortName ?? g.theOffice }),
        office: online ? g.whatNext : g.office,
      }[key!];
  const lead = finished
    ? null
    : {
        about: g.leadAbout,
        bring: g.leadBring,
        fees: g.leadFees,
        go: online ? g.leadGoOnline : null,
        office: g.leadOffice,
      }[key!];
  const stepOf = fill(g.stepOf, { n: step + 1, total: GUIDE_STEPS.length });

  const next = () => onStep(step + 1);
  // only ever opens the list: a second press must not close it again
  const openPicker = () => {
    const el = document.getElementById(`guide-brgy-${s.id}`);
    if (el?.getAttribute("aria-expanded") !== "true") el?.click();
  };
  const primary = finished
    ? { label: g.backToChat, icon: null, run: onClose }
    : key === "go" && !online
      ? { label: g.imHere, icon: "pin", run: next }
      : key === "office"
        ? { label: g.finish, icon: "check", run: next }
        : { label: g.continue, icon: "arrow", run: next };

  return (
    <div
      className={`guide ${open ? "is-open" : ""} ${key === "go" && !online ? "is-map" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      aria-hidden={!open}
      inert={!open}
    >
      <div className="guide-top">
        <button type="button" className="guide-close" aria-label={g.close} onClick={onClose}>
          <Icon name="x" size={20} />
        </button>
        <span className="guide-where">
          {finished ? g.allDone : `${stepOf} · ${stepLabel(key!, online, g)}`}
        </span>
      </div>

      <ol className="guide-progress" aria-label={g.progress}>
        {GUIDE_STEPS.map((st, i) => {
          const state = i === 1 ? (done ? "is-ok" : i < step ? "is-seen" : "") : i < step ? "is-ok" : "";
          return (
            <li key={st.key} className={`${state} ${i === step ? "is-now" : ""}`}>
              <button
                type="button"
                disabled={i > step || (!done && i > BRING)}
                aria-current={i === step ? "step" : undefined}
                aria-label={`${stepLabel(st.key, online, g)}${state === "is-ok" ? g.doneSuffix : ""}`}
                onClick={() => onStep(i)}
              />
            </li>
          );
        })}
      </ol>

      <div className="guide-stage">
        <section key={step} className={`guide-pane ${dir}`} data-step={key ?? "done"}>
          <p className="guide-kicker">
            <span aria-hidden="true">
              <Icon name={STEP_ICON[key ?? "done"]} size={20} />
            </span>
            {finished ? g.finished : stepOf}
          </p>
          <h2 id="guide-title" ref={headingRef} tabIndex={-1}>
            {title}
          </h2>
          {lead && <p className="guide-lead">{lead}</p>}

          {key === "about" && <AboutStep data={data} />}
          {key === "bring" && <BringStep data={data} ready={ready} onToggle={props.onToggle} nudge={nudge} onAsk={props.onAsk} />}
          {key === "fees" && <FeesStep data={data} fee={progress.fee} onFee={props.onFee} />}
          {key === "go" && (
            <GoStep
              data={data}
              done={done}
              route={props.route}
              routing={props.routing}
              mode={props.mode}
              onMode={props.onMode}
              onRoute={props.onRoute}
              map={props.map}
              mapsUrl={props.mapsUrl}
              onToList={() => {
                setNudge((n) => n + 1);
                onStep(1);
              }}
              halls={props.halls}
              districts={props.districts}
              onBarangay={props.onBarangay}
            />
          )}
          {key === "office" && <OfficeStep data={data} />}
          {finished && <DoneStep data={data} saved={props.saved} saving={props.saving} onSave={props.onSave} />}
        </section>
      </div>

      <div className="guide-foot">
        <button
          type="button"
          className={`ask-tint guide-wide guide-primary ${held ? "is-locked" : noHall ? "is-waiting" : ""}`}
          aria-disabled={held || noHall || undefined}
          title={held ? g.tickFirst : undefined}
          onClick={held ? () => setNudge((n) => n + 1) : noHall ? openPicker : primary.run}
        >
          {held ? (
            <>
              <Icon name="lock" size={17} /> {g.tickToContinue}
            </>
          ) : noHall ? (
            <>
              {mt.choose.replace("…", "")}
            </>
          ) : (
            <>
              {primary.label} {primary.icon && <Icon name={primary.icon} size={18} />}
            </>
          )}
        </button>
        {step > 0 && !finished && (
          <button type="button" className="ask-glass guide-wide" onClick={() => onStep(step - 1)}>
            <Icon name="arrow-left" size={17} /> {g.back}
          </button>
        )}
      </div>
    </div>
  );
}
