import { useCallback, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import LandingPage from "./components/landing/LandingPage";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Checklist from "./pages/Checklist";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";
import { AskLoader } from "./components/AskLoader";
import { motionReduced } from "./lib/chatSettings";
import { usePageText } from "./components/pageText";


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

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  // Arriving on a page: the #section isn't there when the browser first looks, so jump to it now.
  // Instant, because a smooth scroll gets cancelled while the page is still settling.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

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
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/ask" element={<Dashboard />} />
        <Route path="/checklist" element={<Checklist />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
