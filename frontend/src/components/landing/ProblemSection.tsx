import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "../../lib/useMediaQuery";

const FRICTION = [
  { icon: "checklist", title: "Requirements in different places", text: "Forms, fees, and steps can be scattered across pages, posters, and office counters." },
  { icon: "map", title: "An office name without a route", text: "Knowing which office handles your request is only useful if you can find it." },
  { icon: "clock", title: "Another trip for a missing document", text: "A missing requirement can mean going home, gathering paperwork, and coming back." },
];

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
  return (
    <section className="landing-chapter problem-chapter" aria-labelledby="problem-heading">
      <div className="chapter-inner problem-layout">
        <div className="problem-main">
          <h2 id="problem-heading"><span>A simple errand.</span> <span>Too many trips.</span></h2>
          <p>It’s easy to get sent from one counter to another when the basics aren’t clear before you leave.</p>
          <div className="problem-road">
            <ProblemJeepney />
          </div>
        </div>
        <ul className="problem-list">
          {FRICTION.map(({ icon, title, text }) => (
            <li key={title}>
              <img className="problem-icon" src={`/images/problem-${icon}.webp`} alt="" width="192" height="192" loading="lazy" />
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
