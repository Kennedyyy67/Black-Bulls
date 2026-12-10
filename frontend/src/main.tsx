import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { SessionProvider } from "./lib/session";
import { ToastProvider } from "./lib/toast";
import { LanguageProvider } from "./lib/i18n";
import "./styles/base.css";
import "./components/landing/landing.css";
import "./styles/signin.css";
import "./styles/saved.css";
import "./styles/appbar.css";
import "./styles/settings.css";
import "./styles/dashboard.css";
import "./styles/pages.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <ToastProvider>
          <LanguageProvider>
            <App />
          </LanguageProvider>
        </ToastProvider>
      </SessionProvider>
    </BrowserRouter>
  </StrictMode>,
);
