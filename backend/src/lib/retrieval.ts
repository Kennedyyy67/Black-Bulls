/**
 * GovPath retrieval: the "R" in RAG.
 *
 * Every service record is split into chunks (overview, requirements, fees, steps,
 * processing) and indexed with BM25 over normalized unigrams + bigrams. Questions in
 * plain English, Filipino or Hiligaynon are normalized through the same pipeline, so
 * "lisensya", "pagkatawo" or "i-renew" land on the same terms as "license",
 * "birth" and "renew".
 *
 * This index is deliberately swappable: `search()` is the only entry point the answer
 * layer uses, so a vector store (e.g. Convex vector search) can replace it later
 * without touching the API or UI.
 */
import { SERVICES } from "../data/services.js";
import type { Service } from "../data/types.js";

export type Intent = "requirements" | "fee" | "time" | "where" | "steps" | "general";
export type Language = "en" | "fil" | "hil";
export type ChunkKind = "overview" | "requirements" | "fees" | "steps" | "processing";

interface Chunk {
  serviceId: string;
  kind: ChunkKind;
  text: string;
  terms: Map<string, number>;
  length: number;
}

// ── Normalization ────────────────────────────────────────────────────────────

/** multi-word phrases collapsed to one canonical term before tokenizing */
const PHRASES: Array<[RegExp, string]> = [
  [/\bnon[\s-]?pro(fessional)?\b/g, " nonpro "],
  [/\bfirst[\s-]?time(r|rs)?\b/g, " firsttime "],
  [/\bjob[\s-]?seek(er|ers|ing)?\b/g, " jobseeker "],
  [/\bfresh[\s-]?grad(uate|uates)?\b/g, " firsttime jobseeker "],
  [/\bunang trabaho\b/g, " firsttime jobseeker "],
  [/\bwala (pa|pang)( ako| akong)?( sang| ng)? (trabaho|obra)\b/g, " firsttime jobseeker "],
  [/\b(bday|b-day|birthday) cert(ificate)?\b/g, " birth certificate "],
  [/\buna nga obra\b/g, " firsttime jobseeker "],
  [/\bfirst job\b/g, " firsttime jobseeker "],
  [/\bmayor'?s permit\b/g, " business permit "],
  [/\bbirth ?cert(ificate)?\b/g, " birth certificate "],
  [/\bno marriage\b/g, " cenomar "],
  [/\bwala(ng)? asawa\b/g, " cenomar "],
  [/\be-?phil-?id\b/g, " ephilid "],
  [/\bphil[\s-]?id\b/g, " philid "],
  [/\bnational id\b/g, " philid national "],
  [/\bphil[\s-]?health\b/g, " philhealth "],
  [/\bss number\b/g, " sss number "],
  [/\bsocial security\b/g, " sss "],
  // "I have a student permit, how do I get a licence?" is about the licence. Only when a licence is named:
  // "I have a student permit, where do I renew it?" must keep talking about the permit.
  [/\b(have|already have|got|already got|hold|holding)\s+(a |an |my )?student'?s?[\s-]?(driver'?s?)?[\s-]?permit\b(?=[\s\S]*\blicen[cs]e)/g, " haspermit "],
  // one term, so "renew a student permit" cannot match the business-permit renewal record through the word "permit"
  [/\bstudent(s)?[\s-]?(driver'?s?)?[\s-]?permit\b/g, " studentpermit "],
  [/\bpro license\b/g, " professional license "],
  [/\bi-?renew\b/g, " renew "],
  [/\bmag-?renew\b/g, " renew "],
  [/\bpag-?renew\b/g, " renew "],
  [/\bmag-?apply\b/g, " apply "],
  [/\bdal-?on\b/g, " dalon "],
  [/\bhow much\b/g, " howmuch "],
  [/\bhow long\b/g, " howlong "],
  [/\bhow many days\b/g, " howlong "],
  [/\bila(ng)? araw\b/g, " howlong "],
  [/\bpila ka adlaw\b/g, " howlong "],
  [/\bbusiness name\b/g, " businessname "],
  [/\bpersonal use\b/g, " personaluse "],
  [/\bpeeled[\s-]?off\b/g, " damaged "],
];

/**
 * Paraphrases that share no real vocabulary with the service they describe, so BM25 alone
 * cannot find them (e.g. "background check" never appears in NBI's indexed text). Each match
 * *appends* the service's own indexing terms rather than replacing the question, so the
 * original wording still counts too. This is a lexical patch, not a model: it only ever
 * points at a service that already exists, and the retrieved content is still that service's
 * real record — nothing here invents an answer.
 */
const CONCEPTS: Array<[RegExp, string]> = [
  // "a background check for a job" — no shared words with the NBI clearance record
  [/\bbackground check\b/g, " nbi clearance "],
  // a card that "stopped working" never says "damaged" or "peeled" — only philsys replacement does
  [/\b(id|card)\b.*\b(stopped working|not working|wala na ga?work|dili na ?gaobra)\b/g, " philid damaged replace "],
];

/** single-token canonical forms (English, Filipino, Hiligaynon → one term) */
const CANON: Record<string, string> = {
  lisensya: "license", lisensiya: "license", lisensia: "license", licence: "license", licenses: "license",
  sedula: "cedula",
  kapanganakan: "birth", pagkatawo: "birth", birthcert: "birth",
  negosyo: "business",
  kasal: "marriage", magpakasal: "marriage", pagpakasal: "marriage", kasalan: "marriage", marry: "marriage",
  married: "marriage", wedding: "marriage", magasawa: "marriage",
  trabaho: "job", obra: "job",
  nawala: "lost", nadula: "lost",
  sira: "damaged", nasira: "damaged", guba: "damaged", naguba: "damaged", damage: "damaged",
  palitan: "replace", ilisan: "replace", replacement: "replace", ilis: "replace", palit: "replace",
  brgy: "barangay", bgy: "barangay", baranggay: "barangay",
  libre: "free", waived: "free", walay: "free",
  magmaneho: "drive", driving: "drive", magdrive: "drive",
  renewal: "renew", irenew: "renew", renewing: "renew", renewed: "renew", renews: "renew",
  registering: "register", registered: "register", replacing: "replace", replaced: "replace",
  updating: "update", updated: "update", cracked: "damaged", broken: "damaged", torn: "damaged",
  scratched: "damaged", stolen: "lost",
  // text-speak and Filipino / Hiligaynon words for contribution and month
  renw: "renew", rnw: "renew", kelangan: "kailangan", bday: "birth", cert: "certificate",
  kontribusyon: "contribution", hulog: "contribution", bulan: "monthly", buwan: "monthly",
  miyembro: "member", membership: "member", magmember: "member",
  magparehistro: "register", rehistro: "register", registration: "register", magpa: "register",
  drivers: "driver", "driver's": "driver",
  propesyonal: "professional", pro: "professional",
  bagong: "new", bag: "new",
  nso: "psa",
  ctc: "cedula",
  sertipiko: "certificate", sertipikasyon: "certification", certificate: "certificate",
  id: "id",
};

const STOP = new Set(
  `a an the to for of in on at by from with and or is are was be been am do does did can could would should will
   i me my mine we our you your it its this that these those there here please hi hello pls thanks thank
   what which who whom whose when why get got want wanted need needs needed apply applying obtain
   po ba ang ng sa mga ko ako akon ka nga sang kag si ni na pa lang man din rin para naman yung iyong ung may mo
   nyo ninyo niyo kami ta kita bala gid ini sini ina sina ito iyan kung kon ano anong ania ari amo dito diri
   kay sang mag maka makakuha kumuha kuha kuhaon magkuha mangayo mag-apply apply dapat gusto luyag kukuha makuha
   kuhanin kuhaa magkuha kami namon amon kanila nila sila siya sya ikaw kamo kayo gid lang tani sige ok okay
   iloilo city ilonggo philippines`
    .split(/\s+/)
    .filter(Boolean),
);

/** intent vocabularies (looked up after phrase normalization) */
const INTENT_WORDS: Record<Exclude<Intent, "general">, string[]> = {
  fee: ["howmuch", "magkano", "pila", "bayad", "bayaran", "presyo", "gastos", "fee", "fees", "cost", "costs",
    "price", "singil", "amount", "charge", "charges", "kantidad", "budget", "pay", "payment"],
  requirements: ["dalhin", "dalon", "kailangan", "kinahanglan", "kinahanglanon", "requirements", "requirement",
    "bring", "documents", "document", "papeles", "dokumento", "require", "required", "checklist", "needed",
    "need", "needs"],
  time: ["howlong", "gaano", "katagal", "tagal", "dugay", "kadugay", "processing", "release", "wait", "hintay",
    "duration", "fast", "quick", "days", "minutes", "hours", "same"],
  where: ["saan", "diin", "where", "location", "address", "located", "office", "opisina", "lugar", "map",
    "nahamtang", "nakalugar", "route", "direction", "directions"],
  steps: ["paano", "pano", "how", "steps", "step", "process", "proseso", "procedure", "paagi", "pamaagi", "online"],
};

const INTENT_LOOKUP = new Map<string, Exclude<Intent, "general">>();
for (const [intent, words] of Object.entries(INTENT_WORDS) as Array<[Exclude<Intent, "general">, string[]]>) {
  for (const w of words) INTENT_LOOKUP.set(w, intent);
}

const LANG_MARKERS: Record<Exclude<Language, "en">, string[]> = {
  fil: ["paano", "pano", "magkano", "saan", "kailangan", "ng", "po", "ba", "gaano", "katagal", "dalhin",
    "kumuha", "yung", "nasira", "palitan", "bagong", "kapanganakan", "walang", "ito", "lang", "naman", "ako",
    "magpakasal", "mag", "ilang", "araw", "nawala", "makakuha", "trabaho", "unang", "kung", "sira", "pumunta"],
  hil: ["pila", "diin", "kinahanglan", "kinahanglanon", "sang", "kag", "bala", "akon", "nga", "sini", "dugay",
    "kadugay", "dalon", "kuhaon", "mahimo", "guba", "ilisan", "pagkatawo", "nadula", "obra", "gid", "ini",
    "kon", "amo", "ano", "luyag", "adlaw", "naguba", "magkuha", "mangayo", "imo", "diri", "ari", "una", "maayong"],
};

/** documents GovPath does cover; naming one means a passport or a job is only the reason for the question */
const COVERED_DOC = /\b(nbi|cenomar|psa|nso|birth cert\w*|sss|philsys|national id|phil[\s-]?id|passport|pasaporte|student'?s? permit|driver'?s? licen[cs]e|business permit|mayor'?s permit|barangay certification)\b/;

/**
 * Services GovPath has no record for. Without this, the nearest covered service (TIN ID → PhilSys ID, police
 * clearance → barangay clearance) would be shown as if it were the answer. `unless` keeps real questions that
 * name a covered service ("CENOMAR for a marriage license") out of this list.
 */
const OUT_OF_SCOPE_TOPICS: Array<{ topic: RegExp; unless?: RegExp }> = [
  { topic: /\b(tin|bir)\b/, unless: COVERED_DOC },
  { topic: /\b(voter|voters|comelec|botante)\b/ },
  { topic: /\b(marriage|wedding) (license|licence|certificate)\b|\blisensya sa kasal\b/, unless: /\b(cenomar|no marriage|single|passport|pasaporte)\b/ },
  { topic: /\b(senior citizens?|senior id|pwd|solo parent)\b/ },
  { topic: /\b(prc|nurse|nursing|board exam|bar exam)\b/, unless: COVERED_DOC },
  { topic: /\b(real property|property tax|land tax|tax declaration|amilyar)\b/ },
  { topic: /\b(indigency|indigent|residency certificate|certificate of residency|good moral)\b/ },
  { topic: /\b(police|pnp)\b/, unless: /\b(passport|pasaporte|business|negosyo)\b/ },
  { topic: /\b(pag-?ibig|hdmf|gsis|postal id)\b/, unless: COVERED_DOC },
  // records held back for now (data/services-held.ts): refused until their fees and sources are confirmed
  { topic: /\b(cedula|sedula|ctc|community tax|residence certificate)\b/ },
  { topic: /\b(dti|business name|pangalan ng negosyo|ngalan sang negosyo)\b/, unless: /\b(business permit|mayor'?s permit|new business)\b/ },
  { topic: /\bphil[\s-]?health\b/ },
  { topic: /\bumid\b/, unless: /\b(nbi|passport|pasaporte|sss number|ss number|register|registration)\b/ },
  {
    topic: /\b(i-?|mag-?|pag-?)?(renew|renw|rnw)\w*\b.*\b(business|mayor'?s|negosyo)\b|\b(business|mayor'?s) permit\b.*\b(i-?|mag-?|pag-?)?(renew|renw|rnw)\w*\b/,
  },
  { topic: /\b(barangay|brgy|bgy) clear[ae]n[cs]e\b/, unless: /\b(business|negosyo|first[\s-]?time|jobseeker|job seeker)\b/ },
  // proof of where someone lives was the barangay clearance's job; the first-time-jobseeker certification is not it
  {
    topic: /\b(document|proof|papel)\b.*\b(live|living|stay|staying|residing|nagaestar|nagapuyo)\b|\b(live|living|stay|staying|residing|nagaestar|nagapuyo)\b.*\b(neighborhood|barangay|lugar)\b/,
    unless: /\b(first[\s-]?time|jobseeker|job seeker|unang trabaho|una nga obra)\b/,
  },
  { topic: /\b(loan|pension|maternity|reimburse\w*)\b/ },
];

/** true when the question is about a service GovPath does not cover */
export function isOutOfScope(text: string): boolean {
  const t = text.toLowerCase().replace(/[’`]/g, "'");
  return OUT_OF_SCOPE_TOPICS.some((o) => o.topic.test(t) && !(o.unless && o.unless.test(t)));
}

export function normalize(text: string): string {
  let t = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’`]/g, "'");
  for (const [re, rep] of PHRASES) t = t.replace(re, rep);
  // GovPath has no student-permit renewal record, and "renew" alone would pull in the business-permit renewal.
  // Checked over the whole question, not one sentence, so "I have a student permit. Where do I renew it?" works too.
  if (/\bstudentpermit\b/.test(t) && !/\b(business|negosyo)\b/.test(t)) t = t.replace(/\b(?:i-?|mag-?|pag-?)?renew\w*/g, " ");
  for (const [re, add] of CONCEPTS) if (re.test(t)) t += add;
  return t;
}

function stem(w: string): string {
  if (w.length > 4 && w.endsWith("s") && !/(ss|us|is|ys)$/.test(w)) return w.slice(0, -1);
  return w;
}

/** raw word list, canonicalized but with stop words kept (used for language + intent detection) */
export function words(text: string): string[] {
  return normalize(text)
    .replace(/'s\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((w) => CANON[w] ?? w);
}

/** content terms used for retrieval: unigrams + adjacent bigrams, stop/intent words removed */
export function terms(text: string, opts: { dropIntentWords?: boolean } = {}): string[] {
  const ws = words(text)
    .map(stem)
    .filter((w) => !STOP.has(w))
    .filter((w) => !(opts.dropIntentWords && INTENT_LOOKUP.has(w)));
  const out = [...ws];
  for (let i = 0; i < ws.length - 1; i++) out.push(`${ws[i]}_${ws[i + 1]}`);
  return out;
}

// ── Index ────────────────────────────────────────────────────────────────────

function repeat(s: string, n: number): string {
  return Array.from({ length: n }, () => s).join(" . ");
}

function chunksFor(s: Service): Array<{ kind: ChunkKind; text: string }> {
  return [
    {
      kind: "overview",
      text: [repeat(s.title, 3), repeat(s.shortTitle, 2), s.officeLabel, repeat(s.keywords.join(" . "), 2)].join(" . "),
    },
    { kind: "requirements", text: [s.shortTitle, ...s.requirements.map((r) => r.label)].join(" . ") },
    {
      kind: "fees",
      text: [s.shortTitle, ...s.fees.map((f) => [f.label, f.amount ?? "", f.note ?? ""].join(" "))].join(" . "),
    },
    { kind: "steps", text: [s.shortTitle, ...s.steps].join(" . ") },
    {
      kind: "processing",
      text: [s.shortTitle, s.processing.counter ?? "", s.processing.release ?? "", s.processing.note ?? ""].join(" . "),
    },
  ];
}

const CHUNKS: Chunk[] = [];
const DF = new Map<string, number>();

for (const s of SERVICES) {
  for (const c of chunksFor(s)) {
    const ts = terms(c.text);
    const tf = new Map<string, number>();
    for (const t of ts) tf.set(t, (tf.get(t) ?? 0) + 1);
    CHUNKS.push({ serviceId: s.id, kind: c.kind, text: c.text, terms: tf, length: ts.length });
    for (const t of tf.keys()) DF.set(t, (DF.get(t) ?? 0) + 1);
  }
}
/**
 * Content words in a question that no service record uses ("adopt", "dragon"). A question with any of these is about
 * something GovPath has no record for, so it must not be read as a follow-up on the service just discussed.
 */
export function unknownWords(question: string): string[] {
  return terms(question, { dropIntentWords: true }).filter((t) => !t.includes("_") && !/^\d+$/.test(t) && !DF.has(t));
}
const AVG_LEN = CHUNKS.reduce((a, c) => a + c.length, 0) / CHUNKS.length;
const N = CHUNKS.length;
const K1 = 1.2;
const B = 0.75;

function idf(t: string): number {
  const df = DF.get(t) ?? 0;
  return Math.log(1 + (N - df + 0.5) / (df + 0.5));
}

function bm25(chunk: Chunk, query: string[]): { score: number; matched: string[] } {
  let score = 0;
  const matched: string[] = [];
  for (const q of new Set(query)) {
    const f = chunk.terms.get(q);
    if (!f) continue;
    matched.push(q);
    const w = q.includes("_") ? 1.6 : 1; // bigram matches are stronger evidence
    score += w * idf(q) * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * chunk.length) / AVG_LEN)));
  }
  return { score, matched };
}

// ── Public API ───────────────────────────────────────────────────────────────

export function detectLanguage(text: string): Language {
  const ws = new Set(normalize(text).split(/[^a-z0-9]+/).filter(Boolean));
  let fil = 0;
  let hil = 0;
  for (const w of LANG_MARKERS.fil) if (ws.has(w)) fil++;
  for (const w of LANG_MARKERS.hil) if (ws.has(w)) hil++;
  if (hil > fil && hil >= 1) return "hil";
  if (fil >= 1) return "fil";
  return "en";
}

export function detectIntent(text: string): Intent {
  const counts = new Map<Intent, number>();
  for (const w of words(text)) {
    const i = INTENT_LOOKUP.get(w) ?? INTENT_LOOKUP.get(stem(w));
    if (i) counts.set(i, (counts.get(i) ?? 0) + 1);
  }
  if (!counts.size) return "general";
  // explicit cost / duration / location words beat the generic "how / paano"
  const order: Intent[] = ["fee", "time", "where", "requirements", "steps"];
  let best: Intent = "general";
  let bestN = 0;
  for (const i of order) {
    const n = counts.get(i) ?? 0;
    if (n > bestN) {
      best = i;
      bestN = n;
    }
  }
  if (best === "steps" && counts.size > 1) {
    const other = order.find((i) => i !== "steps" && counts.has(i));
    if (other) return other;
  }
  return best;
}

export interface Hit {
  serviceId: string;
  score: number;
  /** chunk kinds that matched the question, strongest first */
  sections: ChunkKind[];
  passages: Array<{ kind: ChunkKind; score: number; matched: string[] }>;
}

const INTENT_TO_KIND: Record<Intent, ChunkKind | null> = {
  requirements: "requirements",
  fee: "fees",
  time: "processing",
  steps: "steps",
  where: "overview",
  general: null,
};

export function search(question: string, limit = 4): Hit[] {
  const q = terms(question, { dropIntentWords: true });
  if (!q.length) return [];
  const intent = detectIntent(question);
  const focus = INTENT_TO_KIND[intent];
  const by = new Map<string, Hit>();
  for (const c of CHUNKS) {
    const { score, matched } = bm25(c, q);
    if (score <= 0) continue;
    const hit = by.get(c.serviceId) ?? { serviceId: c.serviceId, score: 0, sections: [], passages: [] };
    hit.passages.push({ kind: c.kind, score, matched });
    by.set(c.serviceId, hit);
  }
  for (const hit of by.values()) {
    hit.passages.sort((a, b) => b.score - a.score);
    const overview = hit.passages.find((p) => p.kind === "overview")?.score ?? 0;
    const rest = hit.passages.filter((p) => p.kind !== "overview").reduce((a, p) => a + p.score, 0);
    const focusBoost = focus ? (hit.passages.find((p) => p.kind === focus)?.score ?? 0) * 0.25 : 0;
    const prior = SERVICES.find((s) => s.id === hit.serviceId)?.prior ?? 1;
    hit.score = (overview + 0.3 * rest + focusBoost) * prior;
    hit.sections = hit.passages.map((p) => p.kind);
  }
  return [...by.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

/** minimum score for a confident answer — below this GovPath says it doesn't know */
export const MIN_SCORE = 3.2;
/** alternatives within this ratio of the top hit are offered as "Did you mean" */
export const ALT_RATIO = 0.72;
