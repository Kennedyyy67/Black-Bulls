/**
 * Answer-accuracy test set: realistic resident questions with the service each should reach.
 * [question, expected service id, expected intent or null when either reading is fine].
 * Run `npm run ask-eval --workspace backend` for the accuracy report; `npm test` fails on any miss.
 */
export type EvalCase = [question: string, service: string, intent: string | null];

const BP_NEW = "iloilo-business-permit-new";
const ID_FIX = "philsys-national-id-replacement-damaged";
const ID_DIGITAL = "philsys-digital-national-id";
const PSA_BC = "psa-birth-certificate";
const PSA_CENOMAR = "psa-cenomar";
const NBI = "nbi-clearance-regular";
const NBI_FT = "nbi-clearance-first-time-jobseeker";
const LTO_SP = "lto-student-driver-permit";
const LTO_NP = "lto-non-professional-driver-license";
const LTO_PRO = "lto-professional-driver-license";
const SSS_REG = "sss-membership-registration";
const BRGY_FT = "iloilo-barangay-certification-first-time-jobseeker";
const PASS_NEW = "dfa-passport-new";
const PASS_RENEW = "dfa-passport-renewal";
const MV = "lto-vehicle-registration-renewal";

export const CASES: EvalCase[] = [
  // ── English ──
  ["What documents do I bring for a new business permit?", BP_NEW, "requirements"],
  ["How long does it take to get a mayor's permit for a new store?", BP_NEW, "time"],
  ["steps to open a small business in the city", BP_NEW, "steps"],
  ["I want to start a sari-sari store, what permits do I need?", BP_NEW, null],
  ["My national ID is damaged, how do I replace it?", ID_FIX, null],
  ["philsys id replacement fee", ID_FIX, "fee"],
  ["the plastic national id cracked", ID_FIX, null],
  ["how to get my digital national ID on my phone", ID_DIGITAL, null],
  ["what is the ephilid and how do I download it", ID_DIGITAL, null],
  ["How much is a PSA birth certificate?", PSA_BC, "fee"],
  ["requirements to request a birth certificate from PSA", PSA_BC, "requirements"],
  ["how many days before my PSA birth certificate is released", PSA_BC, "time"],
  ["can I order a birth cert online", PSA_BC, null],
  ["CENOMAR requirements", PSA_CENOMAR, "requirements"],
  ["certificate of no marriage record fee", PSA_CENOMAR, "fee"],
  ["I need proof that I'm single for my wedding", PSA_CENOMAR, null],
  ["How do I get an NBI clearance?", NBI, "steps"],
  ["nbi clearance fee", NBI, "fee"],
  ["where is the NBI office in Iloilo", NBI, "where"],
  ["how long to get NBI clearance", NBI, "time"],
  ["nbi clearance for first time job seeker is it free", NBI_FT, null],
  ["I'm a fresh graduate, do I pay for NBI?", NBI_FT, null],
  ["How do I apply for a student permit?", LTO_SP, "steps"],
  ["student driver's permit fee", LTO_SP, "fee"],
  ["what do I need to get a student permit at LTO", LTO_SP, "requirements"],
  ["non-professional driver's license requirements", LTO_NP, "requirements"],
  ["how to get a driver's license for my car", LTO_NP, null],
  ["I have a student permit, how do I get a regular license?", LTO_NP, null],
  ["professional driver's license for a jeepney driver", LTO_PRO, null],
  ["how to upgrade to a professional license", LTO_PRO, null],
  ["How do I get an SSS number?", SSS_REG, null],
  ["sss membership requirements for employed", SSS_REG, "requirements"],
  ["first time jobseeker barangay certification", BRGY_FT, null],
  ["free barangay certificate for jobseekers under RA 11261", BRGY_FT, null],

  // ── Filipino / Taglish ──
  ["Ano ang kailangan para sa bagong business permit?", BP_NEW, "requirements"],
  ["gusto kong magbukas ng negosyo, paano?", BP_NEW, null],
  ["nasira ang national id ko, paano palitan?", ID_FIX, null],
  ["paano makuha ang digital national id", ID_DIGITAL, null],
  ["Magkano ang PSA birth certificate?", PSA_BC, "fee"],
  ["paano kumuha ng birth certificate sa PSA", PSA_BC, null],
  ["ilang araw bago makuha ang birth certificate", PSA_BC, "time"],
  ["magpapakasal kami, ano ang kailangan sa PSA cenomar", PSA_CENOMAR, null],
  ["Saan kukuha ng NBI clearance?", NBI, "where"],
  ["magkano ang NBI clearance", NBI, "fee"],
  ["libre ba ang NBI clearance para sa first time job seeker", NBI_FT, null],
  ["Ano ang kailangan para sa student permit?", LTO_SP, "requirements"],
  ["paano kumuha ng lisensya sa pagmamaneho", LTO_NP, null],
  ["paano kumuha ng professional license", LTO_PRO, null],
  ["paano kumuha ng SSS number", SSS_REG, null],
  ["libreng barangay certification para sa unang trabaho", BRGY_FT, null],
  ["anong mga dokumento ang dadalhin para sa nbi", NBI, "requirements"],

  // ── Hiligaynon ──
  ["Ano ang kinahanglan sa pag-open sang negosyo?", BP_NEW, null],
  ["Naguba ang akon national ID, paano ilisan?", ID_FIX, null],
  ["Pila ang bayad sa PSA birth certificate?", PSA_BC, "fee"],
  ["pila ang bayad sa sertipiko sang pagkatawo", PSA_BC, "fee"],
  ["Pila ka adlaw bago makuha ang PSA birth certificate?", PSA_BC, "time"],
  ["Diin makuha ang NBI clearance?", NBI, "where"],
  ["Pila ang bayad sa NBI clearance?", NBI, "fee"],
  ["Ano ang kinahanglan sa NBI clearance?", NBI, "requirements"],
  ["Pila ang bayad sa student permit?", LTO_SP, "fee"],
  ["Paano makakuha sang student permit sa LTO?", LTO_SP, null],
  ["Ano ang kinahanglan para makakuha sang lisensya sa pagmaneho?", LTO_NP, null],
  ["Paano makakuha sang SSS number?", SSS_REG, null],
  ["Ano ang kinahanglan sa pagkuha sang CENOMAR?", PSA_CENOMAR, "requirements"],
  ["libre bala ang NBI para sa una nga obra?", NBI_FT, null],
  ["Ano ang kinahanglan sa barangay certification para sa una nga obra?", BRGY_FT, null],

  // ── Typos, shorthand, short fragments ──
  ["nbi clerance", NBI, null],
  ["psa birth cert price", PSA_BC, "fee"],
  ["drivers licence", LTO_NP, null],
  ["student permit lto fee", LTO_SP, "fee"],
  ["sss number", SSS_REG, null],

  // ── Found by an independent blind test (questions written without seeing the code) ──
  ["Wala pa ako sang trabaho, libre bala ang NBI clearance?", NBI_FT, null],
  ["Pila ang kontribusyon sa SSS kada bulan?", SSS_REG, "fee"],
  ["bday cert kelangan q for psa, pano po", PSA_BC, null],

  // ── Must still be answered although they sit close to an uncovered topic ──
  ["cenomar requirements for a marriage license", PSA_CENOMAR, null],
  ["I'm a senior high school graduate, how do I get an NBI clearance?", NBI, null],
  ["I'm a car owner and need a driver's license", LTO_NP, null],
  // a passport, a job or a student permit is the reason or the situation, not the document being asked for
  ["How do I get a PSA birth certificate for my passport?", PSA_BC, null],
  ["I am a nurse, how do I get an NBI clearance?", NBI, null],
  ["I have a student permit, where do I renew it?", LTO_SP, null],
  ["I have a student permit. Where do I renew it?", LTO_SP, null],
  ["Where do I renew it? I have a student permit", LTO_SP, null],
  ["irenew ang student permit", LTO_SP, null],
  ["I have a student permit. How do I get a license?", LTO_NP, null],

  // ── Paraphrases with no shared vocabulary against the service they describe (concept expansion) ──
  ["I need a background check for a new job", NBI, null],
  ["My government ID stopped working and I need a new one", ID_FIX, null],
  ["ang akon id dili na gaobra, kinahanglan ko bag-o", ID_FIX, null],

  // ── Hiligaynon keyword expansion ──
  ["kinahanglan ko sang klirans sang nbi, wala ako rekord kriminal", NBI, null],
  ["ano ang bulan-bulan nga hulog sa sss", SSS_REG, null],
  // ── Passports and vehicle registration (added with the 15 core records, Dec 2026) ──
  ["how to apply for a passport", PASS_NEW, null],
  ["pasaporte, paano mag-apply?", PASS_NEW, null],
  ["What do I need for a new passport?", PASS_NEW, "requirements"],
  ["first time passport fee", PASS_NEW, "fee"],
  ["How do I renew my passport?", PASS_RENEW, null],
  ["I lost my passport, what do I do?", PASS_RENEW, null],
  ["my passport is expired, how do I renew it", PASS_RENEW, null],
  ["Pila ang bayad sa pag-renew sang pasaporte?", PASS_RENEW, "fee"],
  ["how to register my motorcycle at LTO", MV, null],
  ["Magkano ang bayad sa plate number ng sasakyan?", MV, "fee"],
  ["How do I renew my car registration?", MV, null],
  ["requirements for vehicle registration renewal", MV, "requirements"],
  ["paano i-renew ang rehistro ng motor ko", MV, null],
  ["I already have my NBI, PSA birth certificate, and cedula. How do I get a business permit?", BP_NEW, null],
  ["how to apply for a passport", PASS_NEW, null],
  // ── kept from the hardening branch: licence, backstory and Hiligaynon forms ──
  ["I already have an NBI clearance but it expired, how do I renew it?", NBI, null],
  ["I have a national ID but it cracked, how do I get a new one?", ID_FIX, null],
  ["I have a PSA birth certificate but it is damaged, how to get another copy?", PSA_BC, null],
  ["The NBI clearance I got was wrong, how do I correct the name?", NBI, null],
  ["Name on NBI is wrong. Pwede ba i-correct?", NBI, null],
  ["I already have my NBI, how do I renew my driver's license?", LTO_NP, null],
  ["I don't have a driver's license, how do I start?", LTO_SP, null],
  ["I never had a driver's license, how do I get one?", LTO_SP, null],
  ["I haven't had a driver's license before, what do I need?", LTO_SP, null],
  ["I don't want a police clearance, I need an NBI clearance", NBI, null],
  ["I don't need a police clearance, I need an NBI clearance", NBI, null],
  ["Ayaw ko ng police clearance, NBI clearance ang kailangan ko", NBI, null],
  ["I already have my NBI, how do I renew my license?", LTO_NP, null],
  ["How do I renew my license?", LTO_NP, null],
  ["I have my NBI and cedula. How do I renew my license?", LTO_NP, null],
  ["My license renewal is done, where do I get an NBI clearance?", NBI, null],
  ["nag-renew ako sang lisensya, diin ako makakuha sang PSA birth certificate?", PSA_BC, null],
  ["I already renewed my license. How do I get a business permit?", BP_NEW, null],
  ["wala ko pa lisensya, paano magkuha?", LTO_SP, null],
  ["hindi pa ako nagkaroon ng driver's license", LTO_SP, null],
  ["hindi pa ako nagkaroon ng lisensya, paano?", LTO_SP, null],
  ["wala pa ako ya lisensya sang pagmaneho, ano himuon ko?", LTO_SP, null],
  ["indi pa ako nakatigayon sang lisensya", LTO_SP, null],
];

/** Services GovPath does not cover: the right answer is "I couldn't find that", never a nearby service. */
export const OUT_OF_SCOPE: string[] = [
  "pag-ibig housing loan requirements",
  "TIN ID requirements",
  "how do I register as a voter at COMELEC",
  "how to get a marriage license",
  "PSA marriage certificate requirements",
  "senior citizen ID requirements",
  "Need a certificate of indigency from the barangay for my scholarship",
  "Gusto ko mag-apply ng PRC license para sa nurse",
  "Where to pay real property tax in Iloilo?",
  "sss salary loan requirements",
  "sss pension requirements",
  "philhealth reimbursement",
  "tin number application",
  "police clearance requirements",
  "how do I apply for a scholarship",
  // records held back for now (src/data/services-held.ts): refused until their fees and sources are confirmed
  "How much is a cedula?",
  "Where can I get a community tax certificate in Iloilo?",
  "requirements for community tax certificate",
  "i need a ctc for a job application",
  "How do I renew my business permit?",
  "business permit renewal deadline",
  "fee for renewing mayor's permit",
  "register my business name with DTI",
  "how much is DTI business name registration",
  "sole proprietor business name requirements",
  "How do I register as a PhilHealth member?",
  "philhealth registration requirements",
  "I want to update my PhilHealth records",
  "change my name in philhealth after marriage",
  "I lost my UMID card, what do I do?",
  "how to replace my SSS UMID",
  "What do I need for a barangay clearance?",
  "how much is barangay clearance",
  "barangay clearance for personal use",
  "Magkano ang cedula?",
  "saan pwede kumuha ng sedula",
  "paano mag-renew ng business permit",
  "magkano ang renewal ng permit sa negosyo",
  "paano magparehistro ng pangalan ng negosyo sa DTI",
  "paano mag-member sa philhealth",
  "paano baguhin ang impormasyon sa philhealth",
  "nawala ang UMID ko, paano mag-replace",
  "Paano mag-apply ng barangay clearance para sa personal use?",
  "magkano ang barangay clearance",
  "pano kumuha ng cedula sa city hall",
  "Ano ang kinahanglan para sa barangay clearance?",
  "Pila ang bayad sa barangay clearance?",
  "Pila ang bayad sa cedula?",
  "Diin makakuha sang sedula?",
  "Paano mag-renew sang business permit?",
  "Pila ang bayad sa pag-renew sang business permit?",
  "Paano mag-register sa PhilHealth?",
  "Paano mag-update sang akon PhilHealth?",
  "nadula ang akon umid",
  "brgy clearance",
  "barangay clearence fee",
  "phil health registration",
  "ctc cedula how much",
  "umid lost",
  "pano i-renw ang business permit q sa iloilo city",
  "I hold a student permit. Where do I renew my business permit?",
  "I need a document showing I live in my neighborhood",
  "I need proof that I'm staying in this barangay",
  "pila ang bayad sang buhis para sa sedula",
  "diin ako magpa-miyembro sang philhealth",
  "proof nga nagaestar ako sa sini nga barangay",
  "what's the weather tomorrow",
  "best lechon in iloilo",
  "asdfgh",
];
