import { Link } from "react-router-dom";
import { Icon } from "../Icon";

export function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-scene" aria-hidden="true">
        <img
          className="hero-landscape"
          src="/images/hero-route-background.webp"
          alt=""
          width="3840"
          height="2160"
          fetchPriority="high"
        />
        <div className="hero-stop hero-stop-chat">
          <img src="/images/hero-route-chat.webp" alt="" width="900" height="689" />
          <span className="hero-stop-pin" />
        </div>
        <div className="hero-stop hero-stop-list-first">
          <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
          <span className="hero-stop-pin" />
        </div>
        <div className="hero-stop hero-stop-list-middle">
          <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
          <span className="hero-stop-pin" />
        </div>
        <div className="hero-stop hero-stop-list-last">
          <img src="/images/hero-route-list.webp" alt="" width="863" height="1013" />
          <span className="hero-stop-pin" />
        </div>
        <div className="hero-stop hero-stop-hall">
          <img src="/images/hero-route-hall.webp" alt="" width="900" height="628" />
          <span className="hero-stop-pin" />
        </div>
      </div>
      <div className="hero-content">
        <h1 id="hero-title">A little clarity.<br />An easier city hall trip.</h1>
        <p>
          Know what to bring, what to pay, and where to go.
          Get answers from official sources, with directions to the right office.
        </p>
        <div className="hero-actions">
          <Link className="btn-primary btn-lg" to="/ask">
            Ask your question <Icon name="arrow" size={18} />
          </Link>
          <a className="btn-ghost btn-lg" href="#how">
            See how it works
          </a>
        </div>
        <div className="hero-assurance">
          <ul aria-label="GovPath features">
            <li><Icon name="doc" size={17} /> Cited answers</li>
            <li><Icon name="map" size={17} /> Mapped offices</li>
            <li><Icon name="navigate" size={17} /> GPS directions</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
