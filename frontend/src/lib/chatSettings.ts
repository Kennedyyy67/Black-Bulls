import { useEffect, useLayoutEffect, useState } from "react";

/** Display settings for the chat page, kept on this device. */
export type ChatTheme = "light" | "dark" | "system";
export type ChatTextSize = "standard" | "large" | "larger";
export interface ChatSettings {
  theme: ChatTheme;
  size: ChatTextSize;
  reduceMotion: boolean;
}

const KEY = "gp_chat_settings_v1";
const DARK = "(prefers-color-scheme: dark)";
const DEFAULTS: ChatSettings = { theme: "light", size: "standard", reduceMotion: false };

export function loadChatSettings(): ChatSettings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v === "object" ? { ...DEFAULTS, ...v } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

/** True when the device asks for less motion, or the resident turned it down in Settings. */
export const motionReduced = () =>
  loadChatSettings().reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reads and saves the chat settings, and puts them on <html> (data-chat-theme, data-chat-size,
 * data-chat-motion) while the chat page is open, so its CSS and the entry loader can follow them.
 */
export function useChatSettings() {
  const [settings, setSettings] = useState(loadChatSettings);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(DARK).matches);

  useEffect(() => {
    const mq = window.matchMedia(DARK);
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const theme: "light" | "dark" = settings.theme === "system" ? (systemDark ? "dark" : "light") : settings.theme;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.chatTheme = theme;
    root.dataset.chatSize = settings.size;
    if (settings.reduceMotion) root.dataset.chatMotion = "reduce";
    return () => {
      delete root.dataset.chatTheme;
      delete root.dataset.chatSize;
      delete root.dataset.chatMotion;
    };
  }, [theme, settings.size, settings.reduceMotion]);

  const update = (patch: Partial<ChatSettings>) =>
    setSettings((s) => {
      const next = { ...s, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* private mode: the change still applies for this visit */
      }
      return next;
    });

  return { settings, theme, update };
}
