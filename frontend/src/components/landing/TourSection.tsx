import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../Icon";
import { fill } from "../../lib/i18n";
import { useTourText } from "./text";

type TourText = ReturnType<typeof useTourText>;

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
const screensFor = (t: TourText): Screen[] => [
  {
    img: "/images/tour/1-ask.webp",
    kicker: t.k1,
    title: t.t1,
    text: t.p1,
    rings: [
      { label: t.r11, x: 3.1, y: 27.7, w: 93.8, h: 12.3 },
      { label: t.r12, x: 4.1, y: 41.9, w: 91.8, h: 33.9, right: true },
    ],
    focus: 45,
  },
  {
    img: "/images/tour/2-answer.webp",
    kicker: t.k2,
    title: t.t2,
    text: t.p2,
    rings: [
      { label: t.r21, x: 14, y: 18.5, w: 58, h: 4.2 },
      { label: t.r22, x: 5.1, y: 47.4, w: 89.7, h: 12.9 },
      { label: t.r23, x: 5.1, y: 65.8, w: 89.7, h: 6.9, right: true },
    ],
    focus: 48,
  },
  {
    img: "/images/tour/3-map.webp",
    kicker: t.k3,
    title: t.t3,
    text: t.p3,
    rings: [
      { label: t.r31, x: 43.6, y: 48.4, w: 12.8, h: 6 },
      { label: t.r32, x: 5.9, y: 65.3, w: 62.6, h: 5.9 },
      { label: t.r33, x: 5.9, y: 72.6, w: 88.2, h: 4.5, right: true },
    ],
    focus: 60,
  },
  {
    img: "/images/tour/4-saved.webp",
    kicker: t.k4,
    title: t.t4,
    text: t.p4,
    rings: [
      { label: t.r41, x: 4.1, y: 30.9, w: 91.8, h: 9, right: true },
      { label: t.r42, x: 7.9, y: 55.4, w: 84.1, h: 32 },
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
  const t = useTourText();
  const screens = screensFor(t);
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
      const shift = wide || h <= view ? 0 : Math.max(view - h, Math.min(0, view / 2 - (screens[i].focus / 100) * h));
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
          <h2 id="tour-heading">{t.heading}</h2>
          <p>{t.lead}</p>
        </div>

        <div className="tour">
          <div className="tour-stage" ref={stageRef} aria-hidden="true">
            <div className="tour-now">
              <div className="tour-now-bar">
                {screens.map((s, i) => (
                  <i key={s.img} data-on={i <= active || undefined} />
                ))}
              </div>
              <p>
                <b>
                  {active + 1}/{screens.length} · {screens[active].kicker}
                </b>{" "}
                {screens[active].title}
              </p>
            </div>
            <div className="tour-phone">
              <div className="tour-screen" ref={screenRef}>
                {screens.map((s, i) => (
                  <div key={s.img} className="tour-shot" data-on={i === active || undefined} ref={(el) => void (shotRefs.current[i] = el)}>
                    <img src={s.img} alt="" width={390} height={844} loading={i ? "lazy" : "eager"} decoding="async" onLoad={placeShots} />
                    {s.rings.map((r, k) => (
                      <span
                        key={k}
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
            {screens.map((s, i) => (
              <li
                key={s.img}
                className="tour-step"
                ref={(el) => void (stepRefs.current[i] = el)}
                data-active={i === active || undefined}
                data-done={i < active || undefined}
              >
                <button type="button" className="tour-node" aria-label={fill(t.goToStep, { n: i + 1, name: s.kicker })} onClick={() => goTo(i)}>
                  {i < active ? <Icon name="check" size={16} strokeWidth={3} /> : i + 1}
                </button>
                <div className="tour-body">
                  <span className="tour-kicker">
                    {fill(t.step, { n: i + 1, name: s.kicker })}
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <ul className="tour-notice" aria-label={t.notice}>
                    <li className="tour-notice-title" aria-hidden="true">
                      {t.onScreen}
                    </li>
                    {s.rings.map((r, k) => (
                      <li key={k}>
                        <b>{k + 1}</b>
                        <span>{r.label}</span>
                      </li>
                    ))}
                  </ul>
                  {i === screens.length - 1 && (
                    <Link to="/ask" className="tour-cta">
                      {t.cta} <Icon name="arrow" size={18} />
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
