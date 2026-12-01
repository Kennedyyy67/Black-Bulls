import { Link } from "react-router-dom";
import { AppHeader } from "../components/AppHeader";
import { Icon } from "../components/Icon";

export default function NotFound() {
  return (
    <div className="page">
      <AppHeader />
      <main className="page-main page-center">
        <div className="empty-card">
          <div className="icon-circle">
            <Icon name="map" size={22} />
          </div>
          <span className="eyebrow">404</span>
          <h1>This page took a wrong turn</h1>
          <p>The link may be old or mistyped. Let's get you back on the right path.</p>
          <div className="empty-actions">
            <Link to="/ask" className="btn-primary">
              Ask a question
            </Link>
            <Link to="/" className="btn-ghost">
              Go to the home page
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
