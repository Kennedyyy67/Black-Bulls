import { Link } from "react-router-dom";
import { Icon } from "../Icon";

export function ClosingSection() {
  return (
    <section className="landing-chapter closing-chapter" aria-labelledby="closing-heading">
      <div className="chapter-inner">
        <div className="closing-panel">
          <div className="closing-art" aria-hidden="true">
            <Icon name="pin" size={100} strokeWidth={1.15} />
          </div>
          <h2 id="closing-heading">Start with a question.<br /><strong>Leave with a plan.</strong></h2>
          <p>Get the requirements and directions for your next visit to a government office in Iloilo City.</p>
          <Link className="closing-ask" to="/ask">Ask GovPath <Icon name="arrow" size={22} /></Link>
          <ul className="closing-trust" aria-label="Why residents trust GovPath">
            <li><Icon name="check" size={18} /> Free, no account needed</li>
            <li><Icon name="shield" size={18} /> Cited, never guessed</li>
            <li><Icon name="globe" size={18} /> English, Filipino &amp; Hiligaynon</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
