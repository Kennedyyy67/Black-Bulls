import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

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

  "secnav.home": { en: "Home", fil: "Home", hil: "Home" },
  "secnav.iloilo": { en: "Iloilo", fil: "Iloilo", hil: "Iloilo" },
  "secnav.guides": { en: "Guides", fil: "Mga gabay", hil: "Mga giya" },
  "secnav.directory": { en: "Directory", fil: "Direktoryo", hil: "Direktoryo" },
  "secnav.about": { en: "About GovPath", fil: "Tungkol sa GovPath", hil: "Parte sa GovPath" },
  "secnav.barangayHalls": { en: "Barangay halls", fil: "Mga barangay hall", hil: "Mga barangay hall" },

  "cat.barangay": { en: "Barangay documents", fil: "Mga dokumento sa barangay", hil: "Mga dokumento sa barangay" },
  "cat.civil": { en: "ID & civil records", fil: "ID at civil records", hil: "ID kag civil records" },
  "cat.business": { en: "Business permits", fil: "Permit sa negosyo", hil: "Permit sa negosyo" },
  "cat.nbi": { en: "NBI Clearance", fil: "NBI Clearance", hil: "NBI Clearance" },
  "cat.lto": { en: "LTO & Driving", fil: "LTO at pagmamaneho", hil: "LTO kag pagmaneho" },
  "cat.social": { en: "SSS & passports", fil: "SSS at pasaporte", hil: "SSS kag pasaporte" },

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
  "hero.independent": { en: "Independent guide", fil: "Malayang gabay", hil: "Independente nga giya" },
  "hero.headline": {
    en: "Know what to bring, what to pay, and",
    fil: "Alamin kung ano ang dadalhin, magkano ang babayaran, at",
    hil: "Hibal-i kon ano ang dal-on, tagpila ang bayaran, kag",
  },
  "hero.headlineMark": { en: "where to go", fil: "saan pupunta", hil: "diin makadto" },
  "hero.lede": {
    en: "Answers about Iloilo City documents from official sources, with directions to the right office.",
    fil: "Mga sagot tungkol sa mga dokumento sa Lungsod ng Iloilo mula sa opisyal na pinagmulan, kasama ang direksyon patungo sa tamang opisina.",
    hil: "Mga sabat parte sa mga dokumento sa Siyudad sang Iloilo halin sa opisyal nga ginhalinan, kag direksyon pakadto sa husto nga opisina.",
  },
  "hero.disclaimer": {
    en: "Not an official government service",
    fil: "Hindi opisyal na serbisyo ng gobyerno",
    hil: "Indi opisyal nga serbisyo sang gobyerno",
  },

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

  "trust.heading1": { en: "Nothing here", fil: "Walang dito", hil: "Wala diri" },
  "trust.heading2": { en: "is guessed.", fil: "ang hinuhulaan.", hil: "nga ginapasobra." },
  "trust.intro": {
    en: "GovPath only repeats what the official reference says, and shows you how sure it is.",
    fil: "Inuulit lamang ng GovPath ang sinasabi ng opisyal na sanggunian, at ipinapakita kung gaano ito katiyak.",
    hil: "Ginasulit lang sang GovPath kon ano ang ginasiling sang opisyal nga ginhalinan, kag ginapakita kon daw ano ini kasiguro.",
  },
  "trust.1.title": { en: "Never guessed", fil: "Hindi hinuhulaan", hil: "Wala ginapasobra" },
  "trust.1.text": {
    en: "Answers come verbatim from the Iloilo City service reference. An off-topic or unclear question gets “I couldn't find that, and I won't guess,” plus suggestions, never a made-up fee or requirement.",
    fil: "Ang mga sagot ay direktang galing sa Iloilo City service reference. Ang isang hindi malinaw na tanong ay sasagutin ng “Hindi ko nahanap iyon, at hindi ako huhula,” kasama ang mga suhestiyon, hindi kailanman isang gawa-gawang bayad o requirement.",
    hil: "Ang mga sabat halin gid sa Iloilo City service reference. Ang indi klaro nga pamangkot sabaton sang “Wala ko ini makita, kag indi ako magpasobra,” lakip ang mga suhestyon, indi gid himo-himo nga bayad ukon requirement.",
  },
  "trust.2.title": { en: "Every value is labeled", fil: "May label ang bawat halaga", hil: "Tanan nga halaga may label" },
  "trust.2.text": {
    en: "Fees, requirements and steps carry a status: Fixed, Supplied, Waived, Variable, Estimate or Unverified. A card shows Cited only when its source is confirmed, and Source to check otherwise.",
    fil: "May status ang mga bayad, requirement at hakbang: Takda, Ibinigay, Libre, Nag-iiba, Tantiya o Hindi pa beripikado. Ipinapakita lang ng card ang “may source ang sagot” kapag kumpirmado ang source nito, at “suriin ang source” kung hindi.",
    hil: "May status ang mga bayad, requirement kag lakang: Takda, Ginhatag, Libre, Nagalain-lain, Banta ukon Wala pa nabiripikar. Ginapakita lang sang card ang “may source ang sabat” kon kumpirmado ang ginhalinan, kag “usisaa ang source” kon indi.",
  },
  "trust.3.title": { en: "Checked, not just posted", fil: "Sinuri, hindi lang na-post", hil: "Gin-usisa, indi lang gin-post" },
  "trust.3.text": {
    en: "Each service lists its source document and the date it was last verified. Anything still unconfirmed is flagged on the answer card until an admin re-verifies it.",
    fil: "Nakalista sa bawat serbisyo ang source document nito at ang petsa ng huling pagberipika. Ang anumang hindi pa confirmed ay naka-flag sa answer card hanggang i-re-verify ito ng admin.",
    hil: "Ang kada serbisyo may listahan sang source document kag ang petsa sang katapusan nga pag-verify. Ang bisan ano nga wala pa ma-confirm gina-flag sa answer card tubtob ma-re-verify ini sang admin.",
  },

  "closing.heading1": { en: "Start with a question.", fil: "Magsimula sa isang tanong.", hil: "Sugod sa isa ka pamangkot." },
  "closing.heading2": { en: "Leave with a plan.", fil: "Umalis na may plano.", hil: "Halin nga may plano." },
  "closing.text": {
    en: "Get the requirements and directions for your next visit to a government office in Iloilo City.",
    fil: "Kunin ang mga requirement at direksyon para sa iyong susunod na pagbisita sa isang government office sa Iloilo City.",
    hil: "Kuhaa ang mga requirement kag direksyon para sa imo masunod nga pagkadto sa isa ka government office sa Iloilo City.",
  },
  "closing.cta": { en: "Ask GovPath", fil: "Itanong sa GovPath", hil: "Pamangkot sa GovPath" },
  "closing.trust1": { en: "Free, no account needed", fil: "Libre, walang account na kailangan", hil: "Wala bayad, wala kinahanglan account" },
  "closing.trust2": { en: "Cited, never guessed", fil: "May sanggunian, hindi hinuhulaan", hil: "May ginhalinan, wala ginapasobra" },
  "closing.trust3": { en: "English, Filipino & Hiligaynon", fil: "Ingles, Filipino at Hiligaynon", hil: "Ingles, Filipino kag Hiligaynon" },

  "weather.coverage": {
    en: "Currently GovPath covers Iloilo City, and soon to be Western Visayas.",
    fil: "Kasalukuyang sakop ng GovPath ang Iloilo City, at malapit nang Western Visayas.",
    hil: "Sa karon ginasakop sang GovPath ang Iloilo City, kag madali na lang ang Western Visayas.",
  },
} as const satisfies Record<string, Record<UiLanguage, string>>;

export type UiStringKey = keyof typeof STRINGS;

interface LanguageContextValue {
  language: UiLanguage;
  setLanguage: (language: UiLanguage) => void;
  t: (key: UiStringKey) => string;
}

const LANG_KEY = "gp_lang";

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<UiLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return UI_LANGUAGES.some((l) => l.id === saved) ? (saved as UiLanguage) : "en";
    } catch {
      return "en";
    }
  });
  const setLanguage = useCallback((next: UiLanguage) => {
    setLanguageState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* private mode: keep it for this visit */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key) => STRINGS[key][language],
  }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within a LanguageProvider");
  return ctx;
}

/**
 * A component's own words in the three languages, beside the component.
 * Every language must carry every English key, or the build fails.
 * Use: `const useText = defineText({ en: {...}, fil: {...}, hil: {...} });` then `const tx = useText();`
 */
export function defineText<T extends Record<string, string>>(dict: { en: T } & Record<"fil" | "hil", { [K in keyof T]: string }>) {
  function useText(): T {
    return dict[useLanguage().language] as T;
  }
  /** the words in a given language, outside a component or for another language than the page's */
  useText.in = (language: UiLanguage): T => dict[language] as T;
  return useText;
}

/** "{name}" style placeholders */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}
