import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";
import { ErrorBoundary } from "./components/ErrorBoundary";

// every page but the landing page loads on demand, so Leaflet (map) and the admin tools
// stay out of the first download on slow phones
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Checklist = lazy(() => import("./pages/Checklist"));
const Admin = lazy(() => import("./pages/Admin"));

const TITLES: Record<string, string> = {
  "/": "GovPath — Iloilo City government services, cited and mapped",
  "/auth": "Save your progress · GovPath",
  "/ask": "Ask GovPath · Iloilo City",
  "/checklist": "Your checklist · GovPath",
  "/admin": "Office data · GovPath admin",
};

export default function App() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    document.title = TITLES[pathname] ?? "Page not found · GovPath";
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <ErrorBoundary
      fallback={
        <div className="page-loading" role="alert">
          This page couldn't load — check your connection, then{" "}
          <button type="button" className="btn-text" onClick={() => window.location.reload()}>
            reload
          </button>
          .
        </div>
      }
    >
      <Suspense fallback={<div className="page-loading" role="status">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/ask" element={<Dashboard />} />
          <Route path="/checklist" element={<Checklist />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
