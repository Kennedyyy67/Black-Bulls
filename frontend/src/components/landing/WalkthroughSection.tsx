import { lazy, Suspense, useRef } from "react";
import { Icon } from "../Icon";
import { useJourneyText } from "./text";

const WalkthroughMotion = lazy(() => import("./WalkthroughMotion"));


export function WalkthroughSection() {
  const scope = useRef<HTMLElement>(null);
  const t = useJourneyText();
  const STEPS = [
    { image: "chat", title: t.t1, text: t.p1 },
    { image: "checklist", title: t.t2, text: t.p2 },
    { image: "directions", title: t.t3, text: t.p3 },
  ];

  return (
    <>
      <section ref={scope} id="how" className="landing-chapter journey-chapter" aria-labelledby="journey-heading">
        <div className="chapter-inner journey-layout">
          <div className="journey-intro">
            <h2 id="journey-heading">{t.h1}<br />{t.h2}</h2>
            <p>{t.lead}</p>
            <a className="chapter-link" href="#services">{t.browse} <Icon name="arrow" size={20} /></a>
          </div>
          <ol className="journey-list">
            {STEPS.map(({ title, text, image }) => (
              <li className="journey-stop" key={image}>
                <div className="journey-card">
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                  <picture>
                    <source media="(prefers-reduced-motion: reduce)" srcSet={`/images/journey-${image}-still.svg`} />
                    <img src={`/images/journey-${image}.svg`} alt="" width="156" height="156" loading="lazy" />
                  </picture>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <Suspense fallback={null}>
        <WalkthroughMotion scope={scope} />
      </Suspense>
    </>
  );
}
