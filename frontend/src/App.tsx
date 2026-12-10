import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import LandingPage from "./components/landing/LandingPage";
// The other pages are fetched when first visited. The chat's stylesheets stay imported here,
// in the order they were always bundled, so the cascade doesn't depend on which page loads first.
import "./styles/brief.css";
import "./styles/guide.css";
import "./styles/ask.css";
import { AskLoader } from "./components/AskLoader";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Spinner } from "./components/Icon";
import { motionReduced } from "./lib/chatSettings";
import { usePageText } from "./components/pageText";

const loadDashboard = () => import("./pages/Dashboard");
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(loadDashboard);
const Checklist = lazy(() => import("./pages/Checklist"));
const Admin = lazy(() => import("./pages/Admin"));
const NotFound = lazy(() => import("./pages/NotFound"));

export default function App() {
  const { pathname, hash } = useLocation();
  const p = usePageText();

  // Landing → chat plays a short loader. A reload or a direct link to /ask skips it.
  // Decided during render (not in an effect) so the loader mounts in the same commit as the chat,
  // before the chat's effects run; a deep-linked question can then wait for it.
  const [prevPath, setPrevPath] = useState(pathname);
  const [intro, setIntro] = useState(false);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setIntro(prevPath === "/" && pathname === "/ask" && !motionReduced());
  }
  const endIntro = useCallback(() => setIntro(false), []);

  // The chat is the usual next step, so fetch it once the first page has had time to settle.
  // A failure here is ignored: opening the page tries again and reports it.
  useEffect(() => {
    const id = window.setTimeout(() => void loadDashboard().catch(() => {}), 2500);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    const titles: Record<string, string> = {
      "/": "GovPath — Iloilo City government services, cited and mapped",
      "/auth": p.titleAuth,
      "/ask": p.titleAsk,
      "/checklist": p.titleChecklist,
      "/admin": p.titleAdmin,
    };
    document.title = titles[pathname] ?? p.titleLost;
  }, [pathname, p]);

  return (
    <>
      {intro && <AskLoader onDone={endIntro} />}
      {/* keyed by path, so leaving a page that failed to load clears the message */}
      <ErrorBoundary
        key={pathname}
        fallback={
          <div className="page-wait" role="alert">
            <p>{p.pageFailed}</p>
            <button type="button" className="btn-ghost" onClick={() => window.location.reload()}>{p.reload}</button>
          </div>
        }
      >
        <Suspense
          fallback={
            <div className="page-wait" role="status" aria-label={p.pageLoading}>
              <Spinner size={24} />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/ask" element={<Dashboard />} />
            <Route path="/checklist" element={<Checklist />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  );
}
