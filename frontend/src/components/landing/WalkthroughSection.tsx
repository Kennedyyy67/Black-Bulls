import { lazy, Suspense, useRef } from "react";
import { Icon } from "../Icon";

const WalkthroughMotion = lazy(() => import("./WalkthroughMotion"));

const STEPS = [
  {
    image: "chat", title: "Ask in your own words",
    text: "Start with the task you need to finish, whether it’s getting a clearance, renewing a permit, or replacing an ID.",
  },
  {
    image: "checklist", title: "Check what you need",
    text: "Review the requirements, fees, and steps. Check the source and see which details still need confirmation.",
  },
  {
    image: "directions", title: "Head to the right office",
    text: "Open the matched office on the map. Get walking, driving or jeepney commute directions, plus nearby driving schools and clinics for LTO visits.",
  },
];

export function WalkthroughSection() {
  const scope = useRef<HTMLElement>(null);

  return (
    <>
      <section ref={scope} id="how" className="landing-chapter journey-chapter" aria-labelledby="journey-heading">
        <div className="chapter-inner journey-layout">
          <div className="journey-intro">
            <h2 id="journey-heading">From question<br />to counter.</h2>
            <p>Find out what to bring before you set out, then follow the route to the office.</p>
            <a className="chapter-link" href="#services">Browse the directory <Icon name="arrow" size={20} /></a>
          </div>
          <ol className="journey-list">
            {STEPS.map(({ title, text, image }) => (
              <li className="journey-stop" key={title}>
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
