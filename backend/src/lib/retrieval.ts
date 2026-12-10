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

/** the words that say a document is NOT wanted: "not", "instead of", "I don't need", "ayaw ko ng", "hindi ko kailangan ang" */
const NEG_LEAD = String.raw`(?:not|hindi|dili|indi|(?:kahit|kung|bisan) (?:wala|walang)(?: pa)?(?: ng| ang| akong| ako| ko| sang)*|instead of|rather than|(?:don'?t|do not|doesn'?t|didn'?t|won'?t) (?:want|need)|ayaw (?:ko|nako|namin)(?: ng| sang| sa)?|(?:hindi|di|dili|indi) ko (?:gusto|kailangan|kinahanglan)(?: ng| ang| sang)?)`;

/** a document named only to say it is not wanted: "PSA marriage certificate, not CENOMAR" */
const NEGATED_DOC = new RegExp(String.raw`\b${NEG_LEAD}\s+(an? |the )?(nbi|cenomar|psa|sss|umid|philhealth|cedula|sedula|ctc|dti|digital|renewal|renew|new|bago)\b`, "g");

/** multi-word phrases collapsed to one canonical term before tokenizing */
const PHRASES: Array<[RegExp, string]> = [
  // "I'm not a first timer", "indi na ko first time jobseeker": the very thing the resident says they are not
  [/\b(not|no longer|hindi|indi|dili|di na|never)\s+(na\s+)?(a |an |the |ko |ako )*(first[\s-]?time(r|rs)?( job[\s-]?seek(er|ers)?)?|job[\s-]?seek(er|ers)?)\b/g, " "],
  [/\bnon[\s-]?pro(fessional)?\b/g, " nonpro "],
  [/\bfirst[\s-]?time(r|rs)?\b/g, " firsttime "],
  [/\bjob[\s-]?seek(er|ers|ing)?\b/g, " jobseeker "],
  [/\bfresh[\s-]?grad(uate|uates)?\b/g, " firsttime jobseeker "],
  [/\bunang trabaho\b/g, " firsttime jobseeker "],
  [/\bwala (pa|pang)( ako| akong)?( sang| ng)? (trabaho|obra)\b/g, " firsttime jobseeker "],
  [/\b(bday|b-day|birthday) cert(ificate)?\b/g, " birth certificate "],
  [/\buna nga obra\b/g, " firsttime jobseeker "],
  [/\bfirst job\b/g, " firsttime jobseeker "],
  // starting a shop is a new business, whatever it sells
  [/\b(putting up|put up|set up|setting up|opening|open|start|starting|magtayo|magbukas)\s+(of\s+)?(a |an |my )?(small |new )?(sari[\s-]?sari )?(store|shop|stall|carinderia|restaurant|eatery)\b/g, " new business "],
  [/\b(makapag|mag)-?operate\b/g, " new business "],
  [/\bmayor'?s permit\b/g, " business permit "],
  [/\bbirth ?cert(ificate)?\b/g, " birth certificate "],
  [/\b(no marriage|singleness|single status)\b/g, " cenomar "],
  [/\bnatl\b/g, " national "],
  [/\bcl(?:ea)?r[ae]?n[cs]e\b/g, " clearance "], // clrnce, clrance, clearence
  // "need a new copy for my passport appointment": the passport is what the copy is for, not what is asked
  [/(?<=\b(?:birth certificate|cenomar|nbi)\b[\s\S]*)\bfor (?:my |a |the )?(?:passport|pasaporte)(?: appointment| application)?\b/g, " "],
  [/\bphilhealth ?registration\b/g, " philhealth register "],
  // "wrong" or "mali" next to PhilHealth is a data update; next to any other document it is not
  [/(?<=\bphilhealth\b[^.?!]*)\b(wrong|mali|sayop|incorrect|correct|correction)\b|\b(wrong|mali|sayop|incorrect|correct|correction)\b(?=[^.?!]*\bphilhealth\b)/g, " update "],
  // never held a licence at all: not asking about the licence
  [/\b(?:(?:wala|walang|no|without)\b(?: (?:pa|pang|ko|ako|akong|ya|sang|bisan ano nga))*|(?:hindi|indi|dili|di) pa(?: ako| ko)?(?: (?:nagkaroon|nagkaron|nakakuha|nakatigayon|nakaangkon))?(?: ng| sang)?|(?:i |we )?(?:don'?t|do not|didn'?t|never|haven'?t|have not|hasn'?t)(?: ever)?(?: (?:have|had|held|hold|got|owned))?(?: yet)?)( a| an| any| valid)?\s+(driver'?s? )?(lisensya|lisensiya|licen[cs]e)\b/g, " studentpermit "],
  // learning to drive is the student permit
  [/\b(learn(ing)? (how )?to drive|magtuon (mag-?)?(maneho|drive)|mag-?aral (mag-?)?(maneho|drive|magmaneho))\b/g, " studentpermit "],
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
  // "bagong trabaho" is a new job, not a new business
  [/\b(bagong|new) (trabaho|obra|job)\b/g, " newjob "],
  // a document named only to say it is not wanted: "PSA marriage certificate, not CENOMAR"
  [NEGATED_DOC, " "],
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
  operate: "business", operating: "business",
  enroll: "register", enrol: "register", enrollment: "register",
  natl: "national", nasunog: "damaged", nasunug: "damaged", burnt: "damaged", burned: "damaged", peeling: "damaged",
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
    "need", "needs", "papers", "paper"],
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
const COVERED_DOC = /\b(nbi|cenomar|psa|nso|birth cert\w*|sss|philsys|national id|phil[\s-]?id|passport|pasaporte|student'?s? permit|studentpermit|haspermit|driver'?s? licen[cs]e|ephilid|business permit|mayor'?s permit|barangay certification)\b/;

/**
 * Services GovPath has no record for. Without this, the nearest covered service (TIN ID → PhilSys ID, police
 * clearance → barangay clearance) would be shown as if it were the answer. `unless` keeps real questions that
 * name a covered service ("CENOMAR for a marriage license") out of this list.
 */
const OUT_OF_SCOPE_TOPICS: Array<{ topic: RegExp; unless?: RegExp | ((t: string) => boolean) }> = [
  { topic: /\b(tin|bir)\b/, unless: COVERED_DOC },
  { topic: /\b(voter|voters|comelec|botante)\b/ },
  // "CENOMAR for a marriage license" is about the CENOMAR; "need a CENOMAR for a marriage license, how do I get the license?" is not
  { topic: /\b(marriage|wedding) (license|licence|certificate)\b|\blisensya sa kasal\b/, unless: (t) => /\b(cenomar|no marriage|single|passport|pasaporte)\b/.test(t) && (t.match(/\blicen[cs]e\b/g) ?? []).length < 2 },
  // other PSA civil records; a birth certificate or another covered document named beside them is the question ("his death cert is done, how do I get his PSA birth certificate?")
  { topic: /\b(death|kamatayan|annulment|adoption|divorce|legitimation)\b/, unless: /\b(birth cert\w*|cenomar|nbi|sss|philsys|barangay certification|business permit|student'?s? permit|driver'?s? licen[cs]e|passport|pasaporte)\b/ },
  // things that are not services of the city, LTO or the agencies GovPath covers
  { topic: /\b(franchise|ltfrb|toda)\b|\b(building|construction|occupancy|zoning|electrical|fencing|demolition) permit\b|\bbarangay id\b|\b(traffic violation|violation ticket|traffic ticket|apprehension|confiscat\w*|gin-?confiscate)\b|\b(transfer of ownership|ownership transfer|deed of sale|second[\s-]?hand)\b|\bownership\b|\b(bought|binili|gin-?bakal)\b[^.?!]*\b(from|sa|sang)\b/, unless: COVERED_DOC },
  { topic: /^(?=.*\b(passport|pasaporte)\b)(?=.*(?:\b(?:embassy|consulate)\b|\b(?:in|at|from|sa|sang) (?:hong kong|japan|dubai|singapore|saudi|qatar|kuwait|taiwan|korea|canada|usa|america|london|italy|malaysia|australia)\b))/ },
  // clearances from other bodies stay uncovered even when compared with the NBI clearance
  { topic: /\b(court|rtc|mtc|prosecutor|ombudsman|sandiganbayan) clearance\b/ },
  { topic: /\b(visa|immigration|alien|acr)\b|\b(scholarships?|iskolar\w*)\b|\b(oec|owwa)\b/, unless: COVERED_DOC },
  { topic: /\b(senior citizens?|senior id|pwd|solo parent)\b/, unless: COVERED_DOC },
  // PhilHealth and SSS benefits are not the registration service; a hospital bill or a claim needs no SSS in the same clause
  { topic: /\bhospital bill\b|\bfile (a |my |the )?claims?\b|\bconfinement\b/ },
  { topic: /\b(sss|philhealth)\b[^.?!]*\b(claims?|benefits?|sickness|funeral|retirement|calamity|hospital bill|confinement)\b|\b(claims?|benefits?|sickness|funeral|retirement|calamity)\b[^.?!]*\b(sss|philhealth)\b/ },
  // registering a brand-new vehicle is not covered (transfer of ownership is refused above); renewing a registration is
  { topic: /^(?=.*\b(new|bago|bagong|bag-?o|brand[\s-]?new)\b)(?=.*\b(?:regist\w*|\w*rehistro\w*)\b)(?=.*\b(motorcycle|motor|vehicle|car|truck|tricycle|sasakyan|kotse)\b)/, unless: /\b(renew\w*|renewal)\b/ },
  { topic: /\b(prc|nurse|nursing|board exam|bar exam)\b/, unless: COVERED_DOC },
  // school enrolment ("enroll" is read as "register", which pulled in the vehicle registration)
  { topic: /\b(college|university|kolehiyo|unibersidad)\b/, unless: COVERED_DOC },
  // buying a vehicle is not a registration renewal
  { topic: /^(?=.*\b(buy|buying|purchas\w*|bumili|bibili|bakal|magbakal)\b)(?=.*\b(car|cars|vehicle|motorcycle|motor|truck|sasakyan|kotse)\b)/, unless: /\b(renew\w*|renewal)\b/ },
  { topic: /\b(real property|property tax|land tax|tax declaration|amilyar)\b/ },
  { topic: /\b(indigency|indigent|residency certificate|certificate of residency|good moral)\b/ },
  { topic: /\b(police|pnp)\b/, unless: /\b(passport|pasaporte|business|negosyo)\b/ },
  // other agencies; a covered document named alongside is the question ("CHED scholarship, need a barangay certification?")
  { topic: /\b(owwa|dole|tesda|ched|dswd|4ps|bfp)\b/, unless: COVERED_DOC },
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
  // "sss salary loan" is uncovered; "the bank wants an NBI clearance for my loan" is about the clearance
  { topic: /\b(loan|pension|maternity|reimburse\w*)\b/, unless: (t) => COVERED_DOC.test(t) && !/\b(sss|salary|housing|pag-?ibig|gsis|calamity|emergency|educational)\s+(loan|pension)\b|\b(pension|maternity|reimburse\w*)\b/.test(t) },
];

/**
 * A clause that says what the resident already has or is doing ("I have my NBI clearance", "may SSS na ako",
 * "my DTI is still pending", "nag-apply na ako ng TIN"): documents named there are background, not the question.
 */
const CONTEXT_CLAUSE = new RegExp(
  [
    String.raw`\b(i|we)(?:'ve|\s+have|\s+had|\s+never|\s+don'?t|\s+do not|\s+haven'?t|\s+already|\s+finally|\s+just|\s+got|\s+hold|\s+own|\s+submitted|\s+received|\s+applied|\s+registered|\s*'?m applying|\s+am applying)\b`,
    String.raw`\b(?:already|pending|approved|instead)\b|\b(?:is|are|was|were) (?:all )?(?:done|finished|ready)\b|\bdone na\b|\bafter (?:i|we|getting|receiving|my)\b`,
    String.raw`\bi\s+(?:currently|still|only)\s+(?:have|hold|own)\b`,
    String.raw`\b(?:may|meron|naay)\b(?:\s+\S+){1,4}\s+na\s+(?:ako|ko|kami|akong)\b|\b(?:may|meron|naay)\b(?:\s+\S+){1,4}\s+na\s*$|\bnag-?a(?:pply|play)\b`,
    String.raw`\b(?:nakuha|nakakuha|imbes|natapos)\b|\b(?:kumuha|nagkuha|nakuha) na (?:ako|ko|kami)\b|\b(?:got|have|had) my\b|\bwala pa(?:ng)?\s+(?:gid\s+)?(?:ang|ng|sang)\s+(?:akon|akong|aking|ko)\b|\bkahit wala\b|\b(?:same as|similar to|different from|unlike|parang|kapareho|pareho sang|pareho ng)\b`,
  ].join("|"),
);
/** a clause that asks something is not background, whatever else it says ("kag may penalty bala kung late na ko, paano mag-renew?") */
const QUESTION_WORD = /\b(how|paano|pano|where|saan|diin|what|ano|anong|magkano|pila|when|kailan|pwede|puwede|can|could|should)\b/;

/** a short clause after "I already have my NBI," is one more held document when it names a covered one and says nothing else */
const LIST_ITEM = new RegExp(`${COVERED_DOC.source}|\\b(cedula|sedula|ctc|umid|philhealth|dti)\\b`); // held documents too: "I have my NBI, PSA and cedula"
const NOT_LIST_ITEM = /\b(how|paano|pano|where|saan|diin|what|ano|anong|magkano|pila|when|kailan|pwede|puwede|ngayon|now|naman|next|then|need|want|kailangan|gusto|ako|ko|i|we)\b/;

/** the question split into what is asked and what is only background; asked is empty when every clause is background */
export function splitContext(text: string): { asked: string; context: string } {
  const asked: string[] = [];
  const context: string[] = [];
  // clauses alternate with the separators between them; a short list item after a comma ("I already have my NBI, PSA birth certificate, and cedula") continues the background
  const parts = text.split(/([.?!;,]+|\b(?:but|pero|kaso|however)\b)/);
  let prevContext = false;
  let prevSep = "";
  for (let i = 0; i < parts.length; i += 2) {
    const c = parts[i];
    if (c.trim()) {
      const isContext: boolean =
        (CONTEXT_CLAUSE.test(c) && !QUESTION_WORD.test(c)) ||
        (prevContext && prevSep.startsWith(",") && LIST_ITEM.test(c) && !NOT_LIST_ITEM.test(c) && c.trim().split(/\s+/).length <= 5);
      (isContext ? context : asked).push(c);
      prevContext = isContext;
    }
    prevSep = parts[i + 1] ?? "";
  }
  return { asked: asked.join(" . "), context: context.join(" . ") };
}

/** true when the question is about a service GovPath does not cover */
export function isOutOfScope(text: string): boolean {
  const lower = text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(NEGATED_DOC, " ")
    // "pwede ba walang NBI" asked about a passport: a document the resident says they lack is not what they ask for
    .replace(/\b(walang|without|no)\s+(an? )?(nbi|cenomar|psa|sss|umid|philhealth|cedula|sedula|ctc|dti)\b/g, " ")
    // "a barangay clearance, not a police clearance": the uncovered thing is named only to say it is not wanted
    .replace(new RegExp(String.raw`\b${NEG_LEAD}\s+(an? |the )?(police|pnp|court|passport|tin|voter|postal)\b( clearance| id)?`, "g"), " ")
    // "not loan, not pension, I just want to become an SSS member"
    .replace(/\b(not|hindi|no)\s+(an? )?(loan|pension|benefits?|claims?|maternity)\b/g, " ");
  const { asked } = splitContext(lower);
  const t = asked.trim() ? asked : lower;
  return OUT_OF_SCOPE_TOPICS.some((o) => o.topic.test(t) && !(o.unless && (typeof o.unless === "function" ? o.unless(t) : o.unless.test(t))));
}

export function normalize(text: string): string {
  let t = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’`]/g, "'");
  for (const [re, rep] of PHRASES) t = t.replace(re, rep);
  // "renew my license" with nothing else naming a kind of licence is the driver's license. Not when another kind is named,
  // which would also make an uncovered licence (PRC, passport, marriage...) look like a covered document.
  const asking = t.split(/[,.;?!]\s*/).filter(Boolean).pop() ?? ""; // only the clause that asks: "I renewed my license, now a cedula?" is not about the license
  if (/\brenew\w*/.test(asking) && /\b(licen[cs]e|lisensya|lisensiya)\b/.test(asking) && !/\b(business|negosyo|mayor|bplo|permit|dti|driver|drivers|student|studentpermit|haspermit|professional|pro|non-pro|lto|prc|nurs\w*|teacher|passport|firearm|gun|marriage|kasal|fish\w*|liquor|radio|store|shop|tindahan|stall|restaurant|karinderya|carenderia|sari-sari|company|opera\w*)\b/.test(t)) t = t.replace(/\b(licen[cs]e|lisensya|lisensiya)\b/g, "driver license"); // in place, so it stays in its own clause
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

/** a word GovPath reads: in a record, a stop word, an intent word, or a known spelling of one */
function knownWord(word: string): boolean {
  const w = CANON[word] ?? word;
  return STOP.has(w) || INTENT_LOOKUP.has(w) || DF.has(stem(w));
}

/** document and office names residents misspell ("pasport", "renewl") */
const NAMES = [
  "passport", "pasaporte", "clearance", "certificate", "certification", "license", "registration", "renewal",
  "permit", "business", "barangay", "cenomar", "national", "professional", "student", "vehicle", "motorcycle",
  "driver", "driving",
];

/** edit distance between a and b, stopping early once it passes max */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...row) > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

/**
 * "pasport renewl" → "passport renewal". Only a word no record uses, of five letters or more, is changed, and only to
 * a name above that starts with the same letter and is at most two letters off; anything else is left as typed.
 * Without this, the misspelled name counts for nothing and the shared word ("renewal") picks the wrong record.
 */
export function fixTypos(question: string): string {
  return question.replace(/[A-Za-z]{5,}/g, (typed) => {
    const w = typed.toLowerCase();
    if (knownWord(w)) return typed;
    let best: string | null = null;
    let bestD = 3;
    for (const name of NAMES) {
      if (name[0] !== w[0]) continue;
      const d = distance(w, name, 2);
      if (d < bestD) [best, bestD] = [name, d];
    }
    return best ?? typed;
  });
}

/** a kind of document in front of a general name for one: "gun license", "dog registration", "work permit" */
const KIND_OF_DOC = /\b([a-z]+)(?:'s)? (?:licen[cs]e|lisensya|permit|registration|clearance|certificate)\b/g;
/** words that say what state a document is in, not what kind it is */
const STATE = new Set(["lost", "expired", "old", "valid", "original", "temporary", "current", "previous", "stolen", "printed", "certified", "latest"]);

/**
 * True when the question names a kind of licence, permit, registration, clearance or certificate that no record uses
 * ("gun license", "pet dog registration"): GovPath has no record for it, and answering with the record that merely shares
 * the general word would be a guess. Not when a covered document is also named ("my gun license expired, I need an NBI clearance").
 */
export function namesUncoveredKind(question: string): boolean {
  const t = normalize(question);
  if (COVERED_DOC.test(t)) return false;
  for (const [, kind] of t.matchAll(KIND_OF_DOC)) if (!knownWord(kind) && !STATE.has(kind)) return true;
  return false;
}
const AVG_LEN = CHUNKS.reduce((a, c) => a + c.length, 0) / CHUNKS.length;
const N = CHUNKS.length;
const K1 = 1.2;
const B = 0.75;

function idf(t: string): number {
  const df = DF.get(t) ?? 0;
  return Math.log(1 + (N - df + 0.5) / (df + 0.5));
}

function bm25(chunk: Chunk, query: Map<string, number>): { score: number; matched: string[] } {
  let score = 0;
  const matched: string[] = [];
  for (const [q, weight] of query) {
    const f = chunk.terms.get(q);
    if (!f) continue;
    matched.push(q);
    const w = (q.includes("_") ? 1.6 : 1) * weight; // bigram matches are stronger evidence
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

const CONTEXT_WEIGHT = 0.15;
/** the asking clause names a document of its own, if only as a bare noun ("renew my license"), so what was mentioned earlier stays background */
const NAMES_DOC = /\b(licen[cs]e|lisensya|lisensiya|permit)\b/;
/** the asking clause talks about the thing already mentioned: "replace it", "get a new one", "it expired", "ini", "mali ang ..." */
const REFERS_BACK = /\b(it|its|one|another|ito|nito|ini|ina|niyan|iyan|damaged|expired|lost|wrong|cracked|stolen|nawala|nadula|nasira|naguba|mali|sayop)\b|it's/;

export function search(question: string, limit = 4): Hit[] {
  // terms from "I already have X" clauses still count, but for less than the terms of the clause that asks
  const { asked, context } = splitContext(normalize(question));
  const q = new Map<string, number>();
  // unless the clause that asks points back at it ("how do I replace it?") or says what is wrong with it ("but it is damaged")
  // — but only when the asking clause names no document of its own, and also when it is too short to say what it wants ("how much to renew?")
  const askedTerms = terms(asked, { dropIntentWords: true });
  const generic = askedTerms.filter((t) => !t.includes("_")).length <= 2;
  const weight = !COVERED_DOC.test(asked) && !NAMES_DOC.test(asked) && (generic || REFERS_BACK.test(asked)) ? 1 : CONTEXT_WEIGHT;
  for (const t of terms(context, { dropIntentWords: true })) q.set(t, weight);
  for (const t of askedTerms) q.set(t, 1);
  if (!askedTerms.length) for (const t of q.keys()) q.set(t, 1); // nothing but background: that is the question
  if (!q.size) return [];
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
