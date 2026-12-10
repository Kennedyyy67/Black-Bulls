import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { useProblemText } from "./text";


function ProblemJeepney() {
  const image = useRef<HTMLImageElement>(null);
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const canAnimate = useMediaQuery("(prefers-reduced-motion: no-preference)");

  useEffect(() => {
    if (!canAnimate || hasEnteredView || !image.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.6) setHasEnteredView(true);
    }, { threshold: 0.6 });
    observer.observe(image.current);
    return () => observer.disconnect();
  }, [canAnimate, hasEnteredView]);

  return (
    <img
      ref={image}
      className="problem-jeepney"
      src={canAnimate && hasEnteredView ? "/images/philippine-jeepney.webp" : "/images/philippine-jeepney-still.webp"}
      alt=""
      width="486"
      height="225"
      loading="lazy"
    />
  );
}

export function ProblemSection() {
  const t = useProblemText();
  const FRICTION = [
    { icon: "checklist", title: t.t1, text: t.p1 },
    { icon: "map", title: t.t2, text: t.p2 },
    { icon: "clock", title: t.t3, text: t.p3 },
  ];
  return (
    <section className="landing-chapter problem-chapter" aria-labelledby="problem-heading">
      <div className="chapter-inner problem-layout">
        <div className="problem-main">
          <h2 id="problem-heading"><span>{t.h1}</span> <span>{t.h2}</span></h2>
          <p>{t.lead}</p>
          <div className="problem-road">
            <ProblemJeepney />
          </div>
        </div>
        <ul className="problem-list">
          {FRICTION.map(({ icon, title, text }) => (
            <li key={icon}>
              <img className="problem-icon" src={`/images/problem-${icon}.webp`} alt="" width="192" height="192" loading="lazy" />
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
