import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";

/** a highlighted part of a screen, in % of the 390×844 capture; right puts the number on the right corner */
interface Ring {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  right?: boolean;
}

interface Screen {
  img: string;
  kicker: string;
  title: string;
  text: string;
  rings: Ring[];
  /** where to centre the capture (in %) when the phone window is shorter than the screen */
  focus: number;
}

/*
 * Every screen is a capture of the running app at 390×844 (PSA birth certificate question).
 * Ring positions are the measured boxes of the real elements, as % of the capture.
 */
const SCREENS: Screen[] = [
  {
    img: "/images/tour/1-ask.webp",
    kicker: "Ask",
    title: "Ask the way you'd ask a neighbour",
    text: "Type what you need in your own words, or tap one of the example questions.",
    rings: [
      { label: "Type your question in your own words", x: 3.1, y: 27.7, w: 93.8, h: 12.3 },
      { label: "Or tap an example. English, Filipino or Hiligaynon all work", x: 4.1, y: 41.9, w: 91.8, h: 33.9, right: true },
    ],
    focus: 45,
  },
  {
    img: "/images/tour/2-answer.webp",
    kicker: "Check",
    title: "Get a straight answer, with its source",
    text: "GovPath replies in the language you asked in, and shows what to bring, the fee and how long it takes.",
    rings: [
      { label: "Cited: it comes from a checked source", x: 14, y: 18.5, w: 58, h: 4.2 },
      { label: "The fee and processing time, up front", x: 5.1, y: 47.4, w: 89.7, h: 12.9 },
      { label: "What to bring, with the required items marked", x: 5.1, y: 65.8, w: 89.7, h: 6.9, right: true },
    ],
    focus: 48,
  },
  {
    img: "/images/tour/3-map.webp",
    kicker: "Go",
    title: "Find the office and how to get there",
    text: "Tap Show on map to see the office that handles your request. Pick how you're travelling, then route there once your required documents are ticked.",
    rings: [
      { label: "The office that handles your request", x: 43.6, y: 48.4, w: 12.8, h: 6 },
      { label: "Choose car, walk or jeepney", x: 5.9, y: 65.3, w: 62.6, h: 5.9 },
      { label: "Route there from where you are", x: 5.9, y: 72.6, w: 88.2, h: 4.5, right: true },
    ],
    focus: 60,
  },
  {
    img: "/images/tour/4-saved.webp",
    kicker: "Bring",
    title: "Tick things off before you leave",
    text: "Sign in and tap Save on any answer. Your checklists keep your ticks, so one trip is enough.",
    rings: [
      { label: "See what's ready and what's still to get", x: 4.1, y: 30.9, w: 91.8, h: 9, right: true },
      { label: "Tick each document as you get it", x: 7.9, y: 55.4, w: 84.1, h: 32 },
    ],
    focus: 52,
  },
];

const WIDE = "(min-width: 900px)";

/**
 * "See it work": a phone stays pinned while four steps scroll past it. The step crossing a reading line
 * becomes active, and the phone swaps to that step's real screen with numbered rings on the parts the
 * step talks about. One IntersectionObserver drives it; CSS does all the motion.
 */
export function TourSection() {
  const [active, setActive] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const shotRefs = useRef<Array<HTMLDivElement | null>>([]);

  // the reading line: a third of the way down on wide screens, just under the pinned phone on narrow ones
  const readingLine = () => {
    const stage = stageRef.current;
    if (window.matchMedia(WIDE).matches || !stage) return Math.round(window.innerHeight * 0.36);
    return Math.round(stage.offsetHeight + parseFloat(getComputedStyle(stage).top) + 12);
  };

  // on narrow screens the phone window is shorter than the capture, so pan each capture to its focus
  const placeShots = () => {
    const view = screenRef.current?.clientHeight ?? 0;
    const wide = window.matchMedia(WIDE).matches;
    shotRefs.current.forEach((el, i) => {
      if (!el) return;
      const h = el.offsetHeight;
      const shift = wide || h <= view ? 0 : Math.max(view - h, Math.min(0, view / 2 - (SCREENS[i].focus / 100) * h));
      el.style.setProperty("--shift", `${Math.round(shift)}px`);
    });
  };

  useLayoutEffect(placeShots, []);

  useEffect(() => {
    let io: IntersectionObserver | null = null;
    const watch = () => {
      io?.disconnect();
      const y = Math.min(readingLine(), window.innerHeight - 2);
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            const i = stepRefs.current.indexOf(e.target as HTMLLIElement);
            if (i >= 0) setActive(i);
          }
        },
        { rootMargin: `-${y}px 0px -${window.innerHeight - y - 1}px 0px` },
      );
      stepRefs.current.forEach((el) => el && io!.observe(el));
      placeShots();
    };
    watch();
    let t = 0;
    const onResize = () => {
      window.clearTimeout(t);
      t = window.setTimeout(watch, 150);
    };
    const mq = window.matchMedia(WIDE);
    mq.addEventListener("change", watch);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      io?.disconnect();
      mq.removeEventListener("change", watch);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(t);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = (i: number) => {
    const el = stepRefs.current[i];
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - readingLine() + 8, behavior: calm ? "auto" : "smooth" });
  };

  return (
    <section id="tour" className="landing-chapter tour-chapter" aria-labelledby="tour-heading">
      <div className="chapter-inner">
        <div className="tour-heading">
          <h2 id="tour-heading">See it work.</h2>
          <p>One real question, start to finish. Scroll to follow it through GovPath, on the same screens you'll see on your phone.</p>
        </div>

        <div className="tour">
          <div className="tour-stage" ref={stageRef} aria-hidden="true">
            <div className="tour-now">
              <div className="tour-now-bar">
                {SCREENS.map((s, i) => (
                  <i key={s.kicker} data-on={i <= active || undefined} />
                ))}
              </div>
              <p>
                <b>
                  {active + 1}/{SCREENS.length} · {SCREENS[active].kicker}
                </b>{" "}
                {SCREENS[active].title}
              </p>
            </div>
            <div className="tour-phone">
              <div className="tour-screen" ref={screenRef}>
                {SCREENS.map((s, i) => (
                  <div key={s.img} className="tour-shot" data-on={i === active || undefined} ref={(el) => void (shotRefs.current[i] = el)}>
                    <img src={s.img} alt="" width={390} height={844} loading={i ? "lazy" : "eager"} decoding="async" onLoad={placeShots} />
                    {s.rings.map((r, k) => (
                      <span
                        key={r.label}
                        className={`tour-ring ${r.right ? "is-right" : ""}`}
                        style={{ left: `${r.x}%`, top: `${r.y}%`, width: `${r.w}%`, height: `${r.h}%` }}
                      >
                        <b>{k + 1}</b>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <ol className="tour-steps">
            {SCREENS.map((s, i) => (
              <li
                key={s.kicker}
                className="tour-step"
                ref={(el) => void (stepRefs.current[i] = el)}
                data-active={i === active || undefined}
                data-done={i < active || undefined}
              >
                <button type="button" className="tour-node" aria-label={`Go to step ${i + 1}: ${s.kicker}`} onClick={() => goTo(i)}>
                  {i < active ? <Icon name="check" size={16} strokeWidth={3} /> : i + 1}
                </button>
                <div className="tour-body">
                  <span className="tour-kicker">
                    Step {i + 1} · {s.kicker}
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <ul className="tour-notice" aria-label="What to notice on this screen">
                    <li className="tour-notice-title" aria-hidden="true">
                      On this screen
                    </li>
                    {s.rings.map((r, k) => (
                      <li key={r.label}>
                        <b>{k + 1}</b>
                        <span>{r.label}</span>
                      </li>
                    ))}
                  </ul>
                  {i === SCREENS.length - 1 && (
                    <Link to="/ask" className="tour-cta">
                      Ask your own question <Icon name="arrow" size={18} />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
