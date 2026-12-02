import { Icon } from "../Icon";

const PRINCIPLES: ReadonlyArray<{ icon: string; title: string; text: string }> = [
  {
    icon: "shield",
    title: "Never guessed",
    text: "Answers come verbatim from the Iloilo City service reference. An off-topic or unclear question gets “I couldn’t find that, and I won’t guess,” plus suggestions, never a made-up fee or requirement.",
  },
  {
    icon: "cited",
    title: "Every value is labeled",
    text: "Fees, requirements and steps carry a status: Fixed, Supplied, Waived, Variable, Estimate or Unverified. A card shows Cited only when its source is confirmed, and Source to check otherwise.",
  },
  {
    icon: "clock",
    title: "Checked, not just posted",
    text: "Each service lists its source document and the date it was last verified. Anything still unconfirmed is flagged on the answer card until an admin re-verifies it.",
  },
];

export function TrustSection() {
  return (
    <section id="about" className="landing-chapter trust-chapter" aria-labelledby="trust-heading">
      <div className="chapter-inner">
        <div className="chapter-heading">
          <h2 id="trust-heading">Nothing here<br />is guessed.</h2>
          <p>GovPath only repeats what the official reference says, and shows you how sure it is.</p>
        </div>
        <div className="trust-grid">
          {PRINCIPLES.map(({ icon, title, text }) => (
            <article className="trust-card" key={title}>
              <span className="chapter-icon"><Icon name={icon} size={23} /></span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
