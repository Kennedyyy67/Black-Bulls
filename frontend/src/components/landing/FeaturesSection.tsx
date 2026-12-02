import { useState } from "react";
import { Icon } from "../Icon";

const QUESTIONS = [
  { language: "English", lang: "en", text: "What do I need for a barangay clearance?" },
  { language: "Filipino", lang: "fil", text: "Magkano ang birth certificate?" },
  { language: "Hiligaynon", lang: "hil", text: "Diin makuha ang NBI clearance?" },
];

function QuestionStrip() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="question-strip">
      <div className="question-window">
        <div className="question-track" data-paused={paused || undefined}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined}>
              {QUESTIONS.map(({ language, lang, text }) => (
                <li key={lang}>
                  <span>{language}</span>
                  <p lang={lang}>{text}</p>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button className="question-toggle" type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume examples" : "Pause examples"}
      </button>
    </div>
  );
}

export function FeaturesSection() {
  return (
    <section id="solution" className="landing-chapter solution-chapter" aria-labelledby="solution-heading">
      <div className="chapter-inner">
        <div className="chapter-heading">
          <h2 id="solution-heading">Know before you go. <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" loading="lazy" /></h2>
          <p>Check the documents, fees, and directions before you make the trip.</p>
        </div>
        <div className="capability-grid">
          <article className="capability capability-answer">
            <span className="chapter-icon"><Icon name="doc" size={23} /></span>
            <div>
              <h3>See what to bring</h3>
              <p>Check the requirements, fees, and steps. See where each answer comes from and what’s still being verified.</p>
            </div>
            <ul className="capability-file" aria-hidden="true">
              <li><Icon name="list" size={19} /> Requirements</li>
              <li><Icon name="cited" size={19} /> Fees</li>
              <li><Icon name="clock" size={19} /> Processing time</li>
            </ul>
          </article>
          <article className="capability capability-save">
            <span className="chapter-icon"><Icon name="bookmark" size={23} /></span>
            <div><h3>Save your checklist</h3><p>Sign in to keep track of the documents you’ve gathered.</p></div>
          </article>
          <article className="capability capability-office">
            <span className="chapter-icon"><Icon name="pin" size={23} /></span>
            <div><h3>Find the right office</h3><p>See which office handles the service and where it is on the map.</p></div>
          </article>
          <article className="capability capability-route">
            <span className="chapter-icon"><Icon name="navigate" size={23} /></span>
            <div><h3>Get directions from where you are</h3><p>Choose a starting point for a walking, driving or jeepney commute route, plus nearby driving schools and clinics for LTO visits.</p></div>
          </article>
        </div>
        <QuestionStrip />
      </div>
    </section>
  );
}
