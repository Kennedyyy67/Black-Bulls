import { Link } from "react-router-dom";
import { LogoMark } from "../Logo";
import { Icon } from "../Icon";

export function LandingFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="landing-footer">
      <div className="chapter-inner">
        <div className="landing-footer-main">
          <div className="landing-footer-brand">
            <a className="logo" href="#top" aria-label="GovPath, back to the top">
              <LogoMark />
              <span className="logo-word">GovPath</span>
            </a>
            <p>Find out what to bring, what it costs, and where to go for government services in Iloilo City.</p>
          </div>
          <nav className="landing-footer-nav" aria-label="Footer">
            <div>
              <h2>Explore</h2>
              <ul>
                <li><a href="#services">Service directory</a></li>
                <li><a href="#how">How it works</a></li>
                <li><a href="#solution">What you get</a></li>
              </ul>
            </div>
            <div>
              <h2>Use GovPath</h2>
              <ul>
                <li><Link to="/ask">Ask a question</Link></li>
                <li><Link to="/checklist">My checklist</Link></li>
                {!signedIn && <li><Link to="/auth?next=%2Fask">Sign in</Link></li>}
              </ul>
            </div>
          </nav>
        </div>
        <div className="landing-footer-bottom">
          <p>Built by <strong>Black Bulls</strong> for Code 99: CSS Hackathon 2027 <span>· Smart Cities &amp; Civic Tech</span></p>
          <a href="#top" className="landing-footer-top">
            Back to top <Icon name="arrow" size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}
