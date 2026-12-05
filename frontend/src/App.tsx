import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Checklist from "./pages/Checklist";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";
import { AskLoader } from "./components/AskLoader";

const TITLES: Record<string, string> = {
  "/": "GovPath — Iloilo City government services, cited and mapped",
  "/auth": "Save your progress · GovPath",
  "/ask": "Ask GovPath · Iloilo City",
  "/checklist": "Your checklist · GovPath",
  "/admin": "Office data · GovPath admin",
};

export default function App() {
  const { pathname, hash } = useLocation();

  // Landing → chat plays a short loader. A reload or a direct link to /ask skips it.
  const prevPath = useRef<string | null>(null);
  const [intro, setIntro] = useState(false);
  useLayoutEffect(() => {
    // layout effect, so the chat never paints for a frame before the loader covers it
    const fromLanding = prevPath.current === "/" && pathname === "/ask";
    if (fromLanding && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setIntro(true);
    else if (pathname !== "/ask") setIntro(false);
    prevPath.current = pathname;
  }, [pathname]);
  const endIntro = useCallback(() => setIntro(false), []);

  useEffect(() => {
    document.title = TITLES[pathname] ?? "Page not found · GovPath";
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <>
      {intro && <AskLoader onDone={endIntro} />}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/ask" element={<Dashboard />} />
        <Route path="/checklist" element={<Checklist />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
