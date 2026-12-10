import { useState } from "react";
import { Icon } from "../Icon";
import { useFeaturesText } from "./text";

const QUESTIONS = [
  { language: "English", lang: "en", text: "What do I need for a new passport?" },
  { language: "Filipino", lang: "fil", text: "Magkano ang birth certificate?" },
  { language: "Hiligaynon", lang: "hil", text: "Diin makuha ang NBI clearance?" },
];

function QuestionStrip() {
  const [paused, setPaused] = useState(false);
  const t = useFeaturesText();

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
        {paused ? t.resume : t.pause}
      </button>
    </div>
  );
}

export function FeaturesSection() {
  const t = useFeaturesText();
  return (
    <section id="solution" className="landing-chapter solution-chapter" aria-labelledby="solution-heading">
      <div className="chapter-inner">
        <div className="chapter-heading">
          <h2 id="solution-heading">{t.heading} <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" loading="lazy" /></h2>
          <p>{t.lead}</p>
        </div>
        <div className="capability-grid">
          <article className="capability capability-answer">
            <span className="chapter-icon"><Icon name="doc" size={23} /></span>
            <div>
              <h3>{t.answerTitle}</h3>
              <p>{t.answerText}</p>
            </div>
            <ul className="capability-file" aria-hidden="true">
              <li><Icon name="list" size={19} /> {t.requirements}</li>
              <li><Icon name="cited" size={19} /> {t.fees}</li>
              <li><Icon name="clock" size={19} /> {t.processing}</li>
            </ul>
          </article>
          <article className="capability capability-save">
            <span className="chapter-icon"><Icon name="bookmark" size={23} /></span>
            <div><h3>{t.saveTitle}</h3><p>{t.saveText}</p></div>
          </article>
          <article className="capability capability-office">
            <span className="chapter-icon"><Icon name="pin" size={23} /></span>
            <div><h3>{t.officeTitle}</h3><p>{t.officeText}</p></div>
          </article>
          <article className="capability capability-route">
            <span className="chapter-icon"><Icon name="navigate" size={23} /></span>
            <div><h3>{t.routeTitle}</h3><p>{t.routeText}</p></div>
          </article>
        </div>
        <QuestionStrip />
      </div>
    </section>
  );
}
