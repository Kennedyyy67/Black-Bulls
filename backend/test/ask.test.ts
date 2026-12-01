import { test } from "node:test";
import assert from "node:assert/strict";
import { ask } from "../src/lib/answer.js";
import { detectIntent, detectLanguage } from "../src/lib/retrieval.js";

const CASES: Array<[string, string]> = [
  // English
  ["What do I need for a barangay clearance?", "iloilo-barangay-clearance-personal"],
  ["How much is a PSA birth certificate?", "psa-birth-certificate"],
  ["NBI clearance for first-time jobseekers", "nbi-clearance-first-time-jobseeker"],
  ["How do I renew my business permit?", "iloilo-business-permit-renewal"],
  ["I want to open a new business in Iloilo", "iloilo-business-permit-new"],
  ["register my business name with DTI", "dti-business-name-registration-sole-proprietor"],
  ["where do I get a cedula", "iloilo-ctc-individual"],
  ["my national id photo peeled off", "philsys-national-id-replacement-damaged"],
  ["how to download my digital national ID", "philsys-digital-national-id"],
  ["CENOMAR requirements", "psa-cenomar"],
  ["certificate of no marriage", "psa-cenomar"],
  ["regular nbi clearance fee", "nbi-clearance-regular"],
  ["student driver's permit", "lto-student-driver-permit"],
  ["non-professional driver's license", "lto-non-professional-driver-license"],
  ["professional driver's license requirements", "lto-professional-driver-license"],
  ["how to register for philhealth", "philhealth-membership-registration"],
  ["update my philhealth civil status", "philhealth-member-data-update"],
  ["get an SSS number", "sss-membership-registration"],
  ["I lost my UMID card", "sss-umid-card-service"],
  ["first time jobseeker barangay certification", "iloilo-barangay-certification-first-time-jobseeker"],
  // Filipino
  ["Paano mag-apply ng barangay clearance para sa personal use?", "iloilo-barangay-clearance-personal"],
  ["Magkano ang PSA birth certificate?", "psa-birth-certificate"],
  ["Ano ang kailangan para sa student permit?", "lto-student-driver-permit"],
  ["Saan kukuha ng NBI clearance?", "nbi-clearance-regular"],
  ["paano kumuha ng lisensya", "lto-non-professional-driver-license"],
  ["nasira ang national id ko, paano palitan?", "philsys-national-id-replacement-damaged"],
  ["magkano ang cedula", "iloilo-ctc-individual"],
  ["magpapakasal kami, ano ang kailangan sa PSA cenomar", "psa-cenomar"],
  // Hiligaynon
  ["Ano ang kinahanglan para sa barangay clearance?", "iloilo-barangay-clearance-personal"],
  ["Pila ang bayad sa PSA birth certificate?", "psa-birth-certificate"],
  ["Diin makuha ang NBI clearance?", "nbi-clearance-regular"],
  ["Paano mag-renew sang business permit?", "iloilo-business-permit-renewal"],
  ["nadula ang akon umid", "sss-umid-card-service"],
  ["pila ang bayad sa sertipiko sang pagkatawo", "psa-birth-certificate"],
];

for (const [q, expected] of CASES) {
  test(`"${q}" → ${expected}`, () => {
    const r = ask({ question: q });
    assert.equal(r.type, "answer", `no answer (${r.type})`);
    if (r.type === "answer") assert.equal(r.service.id, expected);
  });
}

test("off-topic questions are refused, not guessed", () => {
  for (const q of ["what's the weather tomorrow", "best lechon in iloilo", "asdfgh"]) {
    assert.equal(ask({ question: q }).type, "nomatch", q);
  }
});

test("follow-up questions stay on the current service", () => {
  const r = ask({ question: "how much?", lastServiceId: "psa-cenomar" });
  assert.equal(r.type, "answer");
  if (r.type === "answer") {
    assert.equal(r.service.id, "psa-cenomar");
    assert.equal(r.intent, "fee");
  }
  const h = ask({ question: "pila?", lastServiceId: "psa-cenomar" });
  assert.equal(h.type, "answer");
});

test("barangay named in the question becomes the matched office", () => {
  const r = ask({ question: "barangay clearance sa Tabuc Suba, Jaro" });
  assert.equal(r.type, "answer");
  if (r.type === "answer") {
    assert.equal(r.barangay?.id, "brgy-jaro-tabuc-suba");
    assert.equal(r.office?.id, "brgy-jaro-tabuc-suba");
  }
});

test("language and intent detection", () => {
  assert.equal(detectLanguage("Paano mag-apply ng barangay clearance?"), "fil");
  assert.equal(detectLanguage("Pila ang bayad sang cedula?"), "hil");
  assert.equal(detectLanguage("How much is a cedula?"), "en");
  assert.equal(detectIntent("How much is a cedula?"), "fee");
  assert.equal(detectIntent("Diin ang opisina sang PSA?"), "where");
  assert.equal(detectIntent("gaano katagal ang NBI clearance"), "time");
  assert.equal(detectIntent("what documents do I bring"), "requirements");
});

test("greetings get a greeting", () => {
  assert.equal(ask({ question: "Hello!" }).type, "smalltalk");
  assert.equal(ask({ question: "maayong aga" }).type, "smalltalk");
});
