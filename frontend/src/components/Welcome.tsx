import { Icon } from "./Icon";

/** Starter questions in all three languages residents use. */
const STARTERS: Array<{ lang: string; q: string; topic: string; icon: string }> = [
  { lang: "Filipino", q: "Paano mag-apply ng barangay clearance para sa personal use?", topic: "Barangay clearance", icon: "flag" },
  { lang: "Hiligaynon", q: "Pila ang bayad sa PSA birth certificate?", topic: "PSA birth certificate", icon: "doc" },
  { lang: "English", q: "NBI clearance for first-time jobseekers", topic: "NBI clearance", icon: "shield" },
  { lang: "English", q: "How do I renew my business permit?", topic: "Business permit renewal", icon: "cited" },
  { lang: "Filipino", q: "Ano ang kailangan para sa student permit?", topic: "LTO student permit", icon: "car" },
  { lang: "Hiligaynon", q: "Diin makuha ang cedula?", topic: "Community tax certificate", icon: "pin" },
];

const TOPICS: Array<[string, string]> = [
  ["Cedula", "How much is a cedula?"],
  ["CENOMAR", "What do I need for a CENOMAR?"],
  ["National ID", "My national ID photo peeled off"],
  ["Driver's license", "How do I get a non-professional driver's license?"],
  ["PhilHealth", "How do I register for PhilHealth?"],
  ["SSS number", "How do I get an SSS number?"],
  ["UMID card", "I lost my UMID card"],
];

const PROMISES = [
  { icon: "cited", title: "Cited", text: "Every answer names its source and when it was last checked." },
  { icon: "pin", title: "Mapped", text: "The matching office lights up on the map beside you." },
  { icon: "navigate", title: "Routed", text: "Tap Route for directions from where you are." },
];

export function Welcome({
  disabled,
  onAsk,
  onUseLocation,
  locating,
}: {
  disabled: boolean;
  onAsk: (q: string) => void;
  onUseLocation: () => void;
  locating: boolean;
}) {
  return (
    <section className="welcome" aria-label="Get started">
      <div className="welcome-persona">
        <span className="welcome-persona-avatar">
          <Icon name="chat" size={22} />
        </span>
        <div className="welcome-persona-text">
          <strong>GovPath Assistant</strong>
          <span>Your Iloilo City civic companion</span>
        </div>
      </div>
      <p className="welcome-disclaimer">Independent, resident-built project · Not an official government service</p>

      <div className="welcome-head">
        <h2>What do you need to get done?</h2>
        <p>Tap a question to try it, or type your own below — in English, Filipino or Hiligaynon.</p>
      </div>

      <button type="button" className="welcome-locate" onClick={onUseLocation} disabled={disabled || locating}>
        <Icon name="locate" size={16} />
        {locating ? "Finding your location…" : "Use my location for accurate routing"}
      </button>

      <div className="starter-grid">
        {STARTERS.map((s) => (
          <button key={s.q} type="button" className="starter" disabled={disabled} onClick={() => onAsk(s.q)}>
            <span className="starter-top">
              <span className="starter-icon">
                <Icon name={s.icon} size={16} />
              </span>
              <span className="starter-lang">{s.lang}</span>
            </span>
            <span className="starter-q">{s.q}</span>
            <span className="starter-topic">
              {s.topic}
              <Icon name="arrow" size={14} />
            </span>
          </button>
        ))}
      </div>

      <div className="welcome-topics">
        <span className="welcome-label">More services</span>
        <div className="topic-chips">
          {TOPICS.map(([label, q]) => (
            <button key={label} type="button" className="chip" disabled={disabled} onClick={() => onAsk(q)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="promise-strip">
        {PROMISES.map((p) => (
          <li key={p.title}>
            <span className="promise-icon">
              <Icon name={p.icon} size={16} />
            </span>
            <span>
              <strong>{p.title}.</strong> {p.text}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
