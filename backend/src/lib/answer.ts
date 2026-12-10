/**
 * GovPath answer layer: the "G" in RAG, done without guessing.
 *
 * The retrieved service record *is* the answer — requirements, fees, steps and
 * processing time are returned verbatim with their source and last-checked date.
 * The only generated text is a one-line lead-in in the resident's language.
 */
import {
  ALT_RATIO,
  MIN_SCORE,
  detectIntent,
  detectLanguage,
  fixTypos,
  isOutOfScope,
  namesUncoveredKind,
  normalize,
  search,
  unknownWords,
  type ChunkKind,
  type Intent,
  type Language,
} from "./retrieval.js";
import { barangayHallList, officeById, serviceById, serviceDTO, type ServiceDTO } from "./directory.js";
import type { Office } from "../data/types.js";

export interface AskRequest {
  question: string;
  /** the service the conversation is currently about, for follow-ups like "how much?" */
  lastServiceId?: string | null;
  /** the resident's previously chosen barangay hall */
  barangayId?: string | null;
  /** the language the resident picked in Settings; when set, it wins over the language detected in the question */
  language?: Language | null;
}

export type AskResponse =
  | {
      type: "answer";
      language: Language;
      intent: Intent;
      intro: string;
      followUp: boolean;
      service: ServiceDTO;
      office: Office | null;
      barangay: Office | null;
      alternatives: Array<{ id: string; title: string }>;
      sections: ChunkKind[];
    }
  | {
      type: "nomatch" | "smalltalk";
      language: Language;
      intent: Intent;
      intro: string;
      suggestions: string[];
    };

const SUGGESTIONS: Record<Language, string[]> = {
  en: [
    "How much is a PSA birth certificate?",
    "NBI clearance for first-time jobseekers",
    "How do I renew my passport?",
    "What do I need for a new business permit?",
  ],
  fil: [
    "Magkano ang PSA birth certificate?",
    "Paano mag-apply ng bagong pasaporte?",
    "Ano ang kailangan para sa student permit?",
    "Saan kukuha ng NBI clearance?",
  ],
  hil: [
    "Pila ang bayad sa PSA birth certificate?",
    "Diin makuha ang NBI clearance?",
    "Ano ang kinahanglan sa student permit?",
    "Paano i-renew ang rehistro sang motor?",
  ],
};

type Templates = Record<Intent, (t: string, o: string) => string>;

/** English article: "an NBI clearance", "a PSA birth certificate", "an SSS UMID card" */
function a(noun: string): string {
  const first = noun.split(/\s+/)[0] ?? "";
  const acronym = /^[A-Z]{2,}$/.test(first);
  const vowel = acronym ? /^[AEFHILMNORSX]/.test(first) : /^[aeiou]/i.test(first);
  return `${vowel ? "an" : "a"} ${noun}`;
}

const LEAD: Record<Language, Templates> = {
  en: {
    requirements: (t, o) => `Here's what to bring for ${a(t)} at ${o}.`,
    fee: (t) => `Here's what ${a(t)} costs — each amount is labelled with how sure we are of it.`,
    time: (t) => `Here's how long ${a(t)} takes, per the GovPath reference.`,
    where: (t, o) => `You can get ${a(t)} at ${o}. It's highlighted on the map.`,
    steps: (t, o) => `Here's how to get ${a(t)} from ${o}.`,
    general: (t, o) => `Here's what you need to know about the ${t} at ${o}.`,
  },
  fil: {
    requirements: (t) => `Ito ang mga kailangang dalhin para sa ${t}.`,
    fee: (t) => `Ito ang bayad para sa ${t} — may label kung gaano kasigurado ang bawat halaga.`,
    time: (t) => `Ito ang tagal ng proseso para sa ${t}.`,
    where: (t, o) => `Makukuha ang ${t} sa ${o}. Naka-highlight ito sa mapa.`,
    steps: (t, o) => `Ganito ang pagkuha ng ${t} sa ${o}.`,
    general: (t, o) => `Ito ang dapat mong malaman tungkol sa ${t} sa ${o}.`,
  },
  hil: {
    requirements: (t) => `Ini ang mga kinahanglanon nga dal-on para sa ${t}.`,
    fee: (t) => `Ini ang bayad para sa ${t} — may label kon daw ano kasiguro ang kada kantidad.`,
    time: (t) => `Amo ini ang kadugayon sang proseso para sa ${t}.`,
    where: (t, o) => `Makuha ang ${t} sa ${o}. Naka-highlight ini sa mapa.`,
    steps: (t, o) => `Amo ini ang paagi sa pagkuha sang ${t} sa ${o}.`,
    general: (t, o) => `Ini ang dapat mo mahibaluan parte sa ${t} sa ${o}.`,
  },
};

const BARANGAY_HINT: Record<Language, string> = {
  en: "Go to the barangay hall where you live — pick your barangay below to see it on the map.",
  fil: "Pumunta sa barangay hall kung saan ka nakatira — piliin ang iyong barangay sa ibaba para makita ito sa mapa.",
  hil: "Kadto sa barangay hall kon diin ka nagaestar — pilia ang imo barangay sa idalom para makita ini sa mapa.",
};

const ONLINE_HINT: Record<Language, string> = {
  en: "This one is done online — there's no office to visit.",
  fil: "Online ito ginagawa — walang opisinang kailangang puntahan.",
  hil: "Online ini ginahimo — wala sing opisina nga kinahanglan kadtuan.",
};

const NOMATCH: Record<Language, string> = {
  en: "I couldn't find that in GovPath's verified records, and I won't guess. Try naming the document or office — for example:",
  fil: "Hindi ko ito nakita sa mga rekord ng GovPath, at hindi ako manghuhula. Subukang banggitin ang dokumento o opisina — halimbawa:",
  hil: "Wala ko ini makita sa mga rekord sang GovPath, kag indi ako magpanghula. Tilawi nga isulat ang ngalan sang dokumento ukon opisina — pareho sini:",
};

const GREETING: Record<Language, string> = {
  en: "Hi! Ask me anything about Iloilo government services — requirements, fees, or where to go.",
  fil: "Kumusta! Magtanong tungkol sa mga serbisyo ng gobyerno sa Iloilo — requirements, bayad, o kung saan pupunta.",
  hil: "Maayong adlaw! Pamangkot parte sa mga serbisyo sang gobyerno sa Iloilo — kinahanglanon, bayad, ukon diin makadto.",
};

const THANKS: Record<Language, string> = {
  en: "You're welcome! Anything else you need for your trip?",
  fil: "Walang anuman! May iba ka pa bang kailangan?",
  hil: "Wala sing anuman! May iban ka pa nga kinahanglan?",
};

const GREETING_RE = /^\s*(hi+|hello|hey|kumusta|kamusta|musta|maayong (aga|udto|hapon|gab-i|adlaw)|good (morning|afternoon|evening)|magandang (umaga|hapon|gabi))\b[\s!.?]*$/i;
const THANKS_RE = /^\s*(thanks?( you)?|ty|salamat( gid| po)?|daghang salamat|maraming salamat)\b[\s!.?]*$/i;

/** Find a barangay hall named in the question, e.g. "…sa Tabuc Suba, Jaro". Longest name wins. */
export function findBarangay(question: string): Office | null {
  const q = ` ${normalize(question).replace(/[^a-z0-9]+/g, " ")} `;
  let best: { hall: Office; len: number; districtHit: boolean } | null = null;
  for (const hall of barangayHallList()) {
    const plain = normalize(hall.shortName.replace(/^Brgy\. /, ""))
      .replace(/\(.*?\)/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    if (plain.length < 4) continue;
    if (!q.includes(` ${plain} `)) continue;
    const districtHit = q.includes(` ${normalize(hall.district).replace(/[^a-z0-9]+/g, " ").trim()} `);
    const cand = { hall, len: plain.length, districtHit };
    if (
      !best ||
      cand.len > best.len ||
      (cand.len === best.len && cand.districtHit && !best.districtHit)
    ) {
      best = cand;
    }
  }
  return best?.hall ?? null;
}

export function ask(req: AskRequest): AskResponse {
  const typed = req.question.trim();
  // misspelled document names read as the name ("pasport" → "passport"); barangay names are matched as typed
  const question = fixTypos(typed);
  const language = req.language ?? detectLanguage(typed);
  const intent = detectIntent(question);

  if (GREETING_RE.test(typed)) {
    return { type: "smalltalk", language, intent, intro: GREETING[language], suggestions: SUGGESTIONS[language] };
  }
  if (THANKS_RE.test(typed)) {
    return { type: "smalltalk", language, intent, intro: THANKS[language], suggestions: [] };
  }

  // an uncovered service, or a kind of licence or registration no record has ("gun license"): say so, never guess
  if (isOutOfScope(question) || namesUncoveredKind(question)) {
    return { type: "nomatch", language, intent, intro: NOMATCH[language], suggestions: SUGGESTIONS[language] };
  }

  const hits = search(question);
  let top = hits[0];
  let followUp = false;

  // Follow-up like "how much?" / "pila?" — stay on the service already being discussed. Not when the question names
  // something no record mentions ("how do I adopt a dragon?"): that is a new question GovPath cannot answer.
  if (
    (!top || top.score < MIN_SCORE) &&
    req.lastServiceId &&
    intent !== "general" &&
    serviceById(req.lastServiceId) &&
    unknownWords(question).length === 0
  ) {
    top = { serviceId: req.lastServiceId, score: MIN_SCORE, sections: [], passages: [] };
    followUp = true;
  }

  const mentionedBarangay = findBarangay(typed);

  // A barangay named on its own ("Tabuc Suba Jaro") while discussing a barangay service
  if ((!top || top.score < MIN_SCORE) && mentionedBarangay && req.lastServiceId) {
    const last = serviceById(req.lastServiceId);
    if (last?.officeId === "barangay") {
      top = { serviceId: last.id, score: MIN_SCORE, sections: [], passages: [] };
      followUp = true;
    }
  }

  if (!top || top.score < MIN_SCORE) {
    return { type: "nomatch", language, intent, intro: NOMATCH[language], suggestions: SUGGESTIONS[language] };
  }

  const service = serviceById(top.serviceId)!;
  const dto = serviceDTO(service);
  const alternatives = followUp
    ? []
    : hits
        .slice(1)
        .filter((h) => h.score >= top.score * ALT_RATIO && h.score >= MIN_SCORE)
        .slice(0, 2)
        .map((h) => ({ id: h.serviceId, title: serviceById(h.serviceId)!.title }));

  let office: Office | null = null;
  let barangay: Office | null = null;
  if (service.officeId === "barangay") {
    barangay = mentionedBarangay ?? officeById(req.barangayId ?? null);
    office = barangay;
  } else {
    office = officeById(service.officeId);
  }

  const short = service.shortTitle.replace(/\s*\(.*\)$/, "");
  // mid-sentence: "student driver's permit", but keep "NBI clearance", "PhilHealth registration"
  const firstWord = short.split(/\s+/)[0] ?? "";
  const name = /^[A-Z][a-z'-]+$/.test(firstWord) ? short[0].toLowerCase() + short.slice(1) : short;
  const officeName = office?.name ?? service.officeLabel;
  let intro = LEAD[language][intent](name, officeName);
  if (service.officeId === "barangay" && !barangay) intro = `${intro} ${BARANGAY_HINT[language]}`;
  if (office?.kind === "online") intro = `${LEAD[language][intent === "where" ? "general" : intent](name, officeName)} ${ONLINE_HINT[language]}`;

  return {
    type: "answer",
    language,
    intent,
    intro,
    followUp,
    service: dto,
    office,
    barangay,
    alternatives,
    sections: top.sections,
  };
}
