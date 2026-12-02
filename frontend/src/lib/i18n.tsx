import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type UiLanguage = "en" | "fil" | "hil";

export const UI_LANGUAGES: ReadonlyArray<{ id: UiLanguage; label: string }> = [
  { id: "en", label: "English" },
  { id: "fil", label: "Filipino" },
  { id: "hil", label: "Hiligaynon" },
];

const STRINGS = {
  "nav.how": { en: "How it works", fil: "Paano ito gumagana", hil: "Paano ini nagaobra" },
  "nav.what": { en: "What you get", fil: "Ano ang makukuha mo", hil: "Ano ang imo makuha" },
  "nav.services": { en: "Services", fil: "Mga serbisyo", hil: "Mga serbisyo" },
  "nav.signin": { en: "Sign in", fil: "Mag-sign in", hil: "Mag-sign in" },
  "nav.checklist": { en: "My checklist", fil: "Aking checklist", hil: "Akon checklist" },
  "nav.ask": { en: "Ask a question", fil: "Magtanong", hil: "Pamangkot" },

  "hero.title1": { en: "A little clarity.", fil: "Konting linaw.", hil: "Gamay nga kasanag." },
  "hero.title2": { en: "An easier city hall trip.", fil: "Mas madaling pagbisita sa city hall.", hil: "Mas mahapos nga bisita sa city hall." },
  "hero.subtitle": {
    en: "Know what to bring, what to pay, and where to go. Get answers from official sources, with directions to the right office.",
    fil: "Alamin kung ano ang dadalhin, magkano ang babayaran, at saan pupunta. Kumuha ng sagot mula sa opisyal na pinagmulan, kasama ang direksyon patungo sa tamang opisina.",
    hil: "Hibal-i kon ano ang dal-on, tagpila ang bayaran, kag diin makadto. Makakuha ka sang sabat halin sa opisyal nga ginhalinan, kag direksyon pakadto sa husto nga opisina.",
  },
  "hero.cta": { en: "Ask your question", fil: "Itanong ang iyong tanong", hil: "Ipamangkot ang imo pamangkot" },
  "hero.secondary": { en: "See how it works", fil: "Tingnan kung paano ito gumagana", hil: "Tan-awa kon paano ini nagaobra" },
  "hero.assurance1": { en: "Cited answers", fil: "May sanggunian na sagot", hil: "May ginhalinan nga sabat" },
  "hero.assurance2": { en: "Mapped offices", fil: "Nakamapang mga opisina", hil: "Nakamapa nga mga opisina" },
  "hero.assurance3": { en: "GPS directions", fil: "GPS na direksyon", hil: "GPS nga direksyon" },
  "hero.stats1": { en: "services covered", fil: "serbisyong sakop", hil: "serbisyo nga nasakop" },
  "hero.stats2": { en: "barangay halls mapped", fil: "barangay hall na nakamapa", hil: "barangay hall nga nakamapa" },
  "hero.stats3": { en: "languages understood", fil: "wikang nauunawaan", hil: "lenguahe nga ginahangpan" },
  "hero.stats4": { en: "city districts covered", fil: "distrito ng lungsod na sakop", hil: "distrito sang siyudad nga nasakop" },

  "beta.message": {
    en: "GovPath is built by developers from Iloilo, created for Code 99: CSS Hackathon 2027 and open to anyone who wants to build on it.",
    fil: "Ginawa ang GovPath ng mga developer mula Iloilo, para sa Code 99: CSS Hackathon 2027 at bukas sa sinumang gustong magpatuloy dito.",
    hil: "Ginhimo ang GovPath sang mga developer halin sa Iloilo, para sa Code 99: CSS Hackathon 2027 kag bukas sa bisan sin-o nga gusto magpadayon sini.",
  },
  "beta.link": { en: "Learn more about GovPath", fil: "Alamin pa ang tungkol sa GovPath", hil: "Tun-i pa ang parte sa GovPath" },

  "footer.tagline": {
    en: "Find out what to bring, what it costs, and where to go for government services in Iloilo City.",
    fil: "Alamin kung ano ang dadalhin, magkano ang babayaran, at saan pupunta para sa mga serbisyo ng pamahalaan sa Iloilo City.",
    hil: "Hibal-i kon ano ang dal-on, tagpila ang bayaran, kag diin makadto para sa mga serbisyo sang gobyerno sa Iloilo City.",
  },
  "footer.promise1": { en: "Free to use", fil: "Libre gamitin", hil: "Wala bayad gamiton" },
  "footer.promise2": { en: "No guesswork, always cited", fil: "Walang hula, laging may sanggunian", hil: "Wala ginapasobra, pirme may ginhalinan" },
  "footer.promise3": { en: "English, Filipino & Hiligaynon", fil: "Ingles, Filipino at Hiligaynon", hil: "Ingles, Filipino kag Hiligaynon" },
} as const satisfies Record<string, Record<UiLanguage, string>>;

export type UiStringKey = keyof typeof STRINGS;

interface LanguageContextValue {
  language: UiLanguage;
  setLanguage: (language: UiLanguage) => void;
  t: (key: UiStringKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<UiLanguage>("en");
  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key) => STRINGS[key][language],
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within a LanguageProvider");
  return ctx;
}
