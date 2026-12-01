import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import LandingPage from "./components/landing/LandingPage";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Checklist from "./pages/Checklist";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";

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
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/ask" element={<Dashboard />} />
      <Route path="/checklist" element={<Checklist />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
