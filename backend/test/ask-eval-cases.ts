/**
 * Answer-accuracy test set: realistic resident questions with the service each should reach.
 * [question, expected service id, expected intent or null when either reading is fine].
 * Run `npm run ask-eval --workspace backend` for the accuracy report; `npm test` fails on any miss.
 */
export type EvalCase = [question: string, service: string, intent: string | null];

const CTC = "iloilo-ctc-individual";
const BP_NEW = "iloilo-business-permit-new";
const BP_RENEW = "iloilo-business-permit-renewal";
const DTI = "dti-business-name-registration-sole-proprietor";
const ID_FIX = "philsys-national-id-replacement-damaged";
const ID_DIGITAL = "philsys-digital-national-id";
const PSA_BC = "psa-birth-certificate";
const PSA_CENOMAR = "psa-cenomar";
const NBI = "nbi-clearance-regular";
const NBI_FT = "nbi-clearance-first-time-jobseeker";
const LTO_SP = "lto-student-driver-permit";
const LTO_NP = "lto-non-professional-driver-license";
const LTO_PRO = "lto-professional-driver-license";
const PH_REG = "philhealth-membership-registration";
const PH_UPD = "philhealth-member-data-update";
const SSS_REG = "sss-membership-registration";
const SSS_UMID = "sss-umid-card-service";
const BRGY = "iloilo-barangay-clearance-personal";
const BRGY_FT = "iloilo-barangay-certification-first-time-jobseeker";

export const CASES: EvalCase[] = [
  // ── English ──
  ["How much is a cedula?", CTC, "fee"],
  ["Where can I get a community tax certificate in Iloilo?", CTC, "where"],
  ["requirements for community tax certificate", CTC, "requirements"],
  ["i need a ctc for a job application", CTC, null],
  ["What documents do I bring for a new business permit?", BP_NEW, "requirements"],
  ["How long does it take to get a mayor's permit for a new store?", BP_NEW, "time"],
  ["steps to open a small business in the city", BP_NEW, "steps"],
  ["I want to start a sari-sari store, what permits do I need?", BP_NEW, null],
  ["How do I renew my business permit?", BP_RENEW, "steps"],
  ["business permit renewal deadline", BP_RENEW, null],
  ["fee for renewing mayor's permit", BP_RENEW, "fee"],
  ["register my business name with DTI", DTI, null],
  ["how much is DTI business name registration", DTI, "fee"],
  ["sole proprietor business name requirements", DTI, "requirements"],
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
  ["How do I register as a PhilHealth member?", PH_REG, null],
  ["philhealth registration requirements", PH_REG, "requirements"],
  ["I want to update my PhilHealth records", PH_UPD, null],
  ["change my name in philhealth after marriage", PH_UPD, null],
  ["How do I get an SSS number?", SSS_REG, null],
  ["sss membership requirements for employed", SSS_REG, "requirements"],
  ["I lost my UMID card, what do I do?", SSS_UMID, null],
  ["how to replace my SSS UMID", SSS_UMID, null],
  ["What do I need for a barangay clearance?", BRGY, "requirements"],
  ["how much is barangay clearance", BRGY, "fee"],
  ["barangay clearance for personal use", BRGY, null],
  ["first time jobseeker barangay certification", BRGY_FT, null],
  ["free barangay certificate for jobseekers under RA 11261", BRGY_FT, null],

  // ── Filipino / Taglish ──
  ["Magkano ang cedula?", CTC, "fee"],
  ["saan pwede kumuha ng sedula", CTC, "where"],
  ["Ano ang kailangan para sa bagong business permit?", BP_NEW, "requirements"],
  ["gusto kong magbukas ng negosyo, paano?", BP_NEW, null],
  ["paano mag-renew ng business permit", BP_RENEW, null],
  ["magkano ang renewal ng permit sa negosyo", BP_RENEW, "fee"],
  ["paano magparehistro ng pangalan ng negosyo sa DTI", DTI, null],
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
  ["paano mag-member sa philhealth", PH_REG, null],
  ["paano baguhin ang impormasyon sa philhealth", PH_UPD, null],
  ["paano kumuha ng SSS number", SSS_REG, null],
  ["nawala ang UMID ko, paano mag-replace", SSS_UMID, null],
  ["Paano mag-apply ng barangay clearance para sa personal use?", BRGY, null],
  ["magkano ang barangay clearance", BRGY, "fee"],
  ["libreng barangay certification para sa unang trabaho", BRGY_FT, null],
  ["pano kumuha ng cedula sa city hall", CTC, null],
  ["anong mga dokumento ang dadalhin para sa nbi", NBI, "requirements"],

  // ── Hiligaynon ──
  ["Ano ang kinahanglan para sa barangay clearance?", BRGY, "requirements"],
  ["Pila ang bayad sa barangay clearance?", BRGY, "fee"],
  ["Pila ang bayad sa cedula?", CTC, "fee"],
  ["Diin makakuha sang sedula?", CTC, "where"],
  ["Ano ang kinahanglan sa pag-open sang negosyo?", BP_NEW, null],
  ["Paano mag-renew sang business permit?", BP_RENEW, null],
  ["Pila ang bayad sa pag-renew sang business permit?", BP_RENEW, "fee"],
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
  ["Paano mag-register sa PhilHealth?", PH_REG, null],
  ["Paano mag-update sang akon PhilHealth?", PH_UPD, null],
  ["Paano makakuha sang SSS number?", SSS_REG, null],
  ["nadula ang akon umid", SSS_UMID, null],
  ["Ano ang kinahanglan sa pagkuha sang CENOMAR?", PSA_CENOMAR, "requirements"],
  ["libre bala ang NBI para sa una nga obra?", NBI_FT, null],
  ["Ano ang kinahanglan sa barangay certification para sa una nga obra?", BRGY_FT, null],

  // ── Typos, shorthand, short fragments ──
  ["brgy clearance", BRGY, null],
  ["barangay clearence fee", BRGY, "fee"],
  ["nbi clerance", NBI, null],
  ["psa birth cert price", PSA_BC, "fee"],
  ["phil health registration", PH_REG, null],
  ["drivers licence", LTO_NP, null],
  ["student permit lto fee", LTO_SP, "fee"],
  ["ctc cedula how much", CTC, "fee"],
  ["sss number", SSS_REG, null],
  ["umid lost", SSS_UMID, null],

  // ── Found by an independent blind test (questions written without seeing the code) ──
  ["Wala pa ako sang trabaho, libre bala ang NBI clearance?", NBI_FT, null],
  ["Pila ang kontribusyon sa SSS kada bulan?", SSS_REG, "fee"],
  ["pano i-renw ang business permit q sa iloilo city", BP_RENEW, null],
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
  ["I hold a student permit. Where do I renew my business permit?", BP_RENEW, null],
  ["I have a student permit. How do I get a license?", LTO_NP, null],
  // the document already held is the subject: the clause that asks points back at it or says what is wrong with it
  ["I have a UMID card but it's damaged, how do I replace it?", SSS_UMID, null],
  ["I already have an NBI clearance but it expired, how do I renew it?", NBI, null],
  ["May PhilHealth na ako pero mali ang pangalan, paano ayusin?", PH_UPD, null],
  ["I have a business permit already, how do I renew it?", BP_RENEW, null],
  ["I have a national ID but it cracked, how do I get a new one?", ID_FIX, null],
  ["Naay akon UMID pero nadula, paano ilisan?", SSS_UMID, null],
  ["May business permit na ako, paano i-renew ito?", BP_RENEW, null],
  ["Naay akon PhilHealth pero sayop ang ngalan, paano ayuson ini?", PH_UPD, null],
  ["I have a cedula from last year, where do I get a new one?", CTC, null],
  ["I have an SSS number but lost my UMID, what do I do?", SSS_UMID, null],
  ["I have a PSA birth certificate but it is damaged, how to get another copy?", PSA_BC, null],
  // found by the independent review: "wrong" is only a PhilHealth data update when it is about PhilHealth, and a short
  // question about a document the resident holds ("how much to renew?") is about that document
  ["The NBI clearance I got was wrong, how do I correct the name?", NBI, null],
  ["Name on NBI is wrong. Pwede ba i-correct?", NBI, null],
  ["I have a barangay clearance already. How much to renew?", BRGY, null],
  ["I have been living here for years, may barangay clearance na ako. Magkano ang renew?", BRGY, null],
  ["I already got my PSA birth certificate, and I lost my wallet. How do I register for PhilHealth?", PH_REG, null],
  ["I already have my NBI clearance, but how do I get a barangay clearance? It is for a job.", BRGY, null],
  ["What do I need for a barangay clearance, not a police clearance?", BRGY, null],
  ["I have a PhilHealth account but my employer details are wrong, how do I correct?", PH_UPD, null],
  // found by the pull request review: held documents listed with commas, negated licences and "I don't need" negations
  ["I already have my NBI, PSA birth certificate, and cedula. How do I get a business permit?", BP_NEW, null],
  ["I already have my NBI, how do I renew my driver's license?", LTO_NP, null],
  ["I don't have a driver's license, how do I start?", "lto-student-driver-permit", null],
  ["I never had a driver's license, how do I get one?", "lto-student-driver-permit", null],
  ["I haven't had a driver's license before, what do I need?", "lto-student-driver-permit", null],
  ["I don't want a police clearance, I need an NBI clearance", NBI, null],
  ["I don't need a police clearance, I need an NBI clearance", NBI, null],
  ["Ayaw ko ng police clearance, NBI clearance ang kailangan ko", NBI, null],
  ["kumuha na ako ng barangay clearance kahapon, ngayon cedula naman, saan sa city hall?", CTC, null],
  // bare "license" in a renewal question is the driver's license (review round 2); another kind of licence is not
  ["I already have my NBI, how do I renew my license?", LTO_NP, null],
  ["How do I renew my license?", LTO_NP, null],
  ["renew my business license", BP_RENEW, null],
  ["renew my license for the store", BP_RENEW, null],
  ["I have my NBI and cedula. How do I renew my license?", LTO_NP, null],
  // a renewal in the backstory, a different question: the license is not what is asked
  ["I renewed my license last month, now how do I get a cedula?", CTC, null],
  ["Na-renew ko na ang lisensya ko. Paano kumuha ng barangay clearance?", BRGY, null],
  ["My license renewal is done, where do I get an NBI clearance?", NBI, null],
  ["nag-renew ako sang lisensya, diin ako makakuha sang PSA birth certificate?", PSA_BC, null],
  ["I already renewed my license. How do I get a business permit?", BP_NEW, null],
  // never held a license, in Filipino and Hiligaynon word order (review round 2)
  ["wala ko pa lisensya, paano magkuha?", LTO_SP, null],
  ["hindi pa ako nagkaroon ng driver's license", LTO_SP, null],
  ["hindi pa ako nagkaroon ng lisensya, paano?", LTO_SP, null],
  ["wala pa ako ya lisensya sang pagmaneho, ano himuon ko?", LTO_SP, null],
  ["indi pa ako nakatigayon sang lisensya", LTO_SP, null],
];

/** Services GovPath does not cover: the right answer is "I couldn't find that", never a nearby service. */
export const OUT_OF_SCOPE: string[] = [
  "how to apply for a passport",
  "pag-ibig housing loan requirements",
  "TIN ID requirements",
  "how do I register as a voter at COMELEC",
  "how to get a marriage license",
  "PSA marriage certificate requirements",
  "senior citizen ID requirements",
  "how to register my motorcycle at LTO",
  "Need a certificate of indigency from the barangay for my scholarship",
  "Magkano ang bayad sa plate number ng sasakyan?",
  "Gusto ko mag-apply ng PRC license para sa nurse",
  "Where to pay real property tax in Iloilo?",
  "sss salary loan requirements",
  "sss pension requirements",
  "philhealth reimbursement",
  "pasaporte, paano mag-apply?",
  "tin number application",
  "police clearance requirements",
  "how do I apply for a scholarship",
  "what's the weather tomorrow",
  "best lechon in iloilo",
  "asdfgh",
];
