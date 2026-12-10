import { test } from "node:test";
import assert from "node:assert/strict";
import { ask } from "../src/lib/answer.js";
import { detectIntent, detectLanguage } from "../src/lib/retrieval.js";

const CASES: Array<[string, string]> = [
  // English
  ["How much is a PSA birth certificate?", "psa-birth-certificate"],
  ["NBI clearance for first-time jobseekers", "nbi-clearance-first-time-jobseeker"],
  ["I want to open a new business in Iloilo", "iloilo-business-permit-new"],
  ["my national id photo peeled off", "philsys-national-id-replacement-damaged"],
  ["how to download my digital national ID", "philsys-digital-national-id"],
  ["CENOMAR requirements", "psa-cenomar"],
  ["certificate of no marriage", "psa-cenomar"],
  ["regular nbi clearance fee", "nbi-clearance-regular"],
  ["student driver's permit", "lto-student-driver-permit"],
  ["non-professional driver's license", "lto-non-professional-driver-license"],
  ["professional driver's license requirements", "lto-professional-driver-license"],
  ["get an SSS number", "sss-membership-registration"],
  ["first time jobseeker barangay certification", "iloilo-barangay-certification-first-time-jobseeker"],
  ["How do I renew my passport?", "dfa-passport-renewal"],
  ["requirements for a new passport", "dfa-passport-new"],
  ["How do I renew my car registration?", "lto-vehicle-registration-renewal"],
  // Filipino
  ["Magkano ang PSA birth certificate?", "psa-birth-certificate"],
  ["Ano ang kailangan para sa student permit?", "lto-student-driver-permit"],
  ["Saan kukuha ng NBI clearance?", "nbi-clearance-regular"],
  ["paano kumuha ng lisensya", "lto-non-professional-driver-license"],
  ["nasira ang national id ko, paano palitan?", "philsys-national-id-replacement-damaged"],
  ["magpapakasal kami, ano ang kailangan sa PSA cenomar", "psa-cenomar"],
  // Hiligaynon
  ["Pila ang bayad sa PSA birth certificate?", "psa-birth-certificate"],
  ["Diin makuha ang NBI clearance?", "nbi-clearance-regular"],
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
  const r = ask({ question: "first time jobseeker certification sa Tabuc Suba, Jaro" });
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

test("an unrelated question after an answer is refused, not answered with the last service", () => {
  for (const question of ["how do I adopt a dragon", "how do I build a house", "how much is a haircut"]) {
    const r = ask({ question, lastServiceId: "nbi-clearance-regular" });
    assert.equal(r.type, "nomatch", question);
  }
  // real follow-ups still stay on the service being discussed
  for (const question of ["how much?", "pila?", "diin ini?", "where is the office?", "can I do it online?"]) {
    const r = ask({ question, lastServiceId: "nbi-clearance-regular" });
    assert.equal(r.type, "answer", question);
    assert.equal(r.type === "answer" && r.service.id, "nbi-clearance-regular", question);
  }
});

test("a saved barangay id that is not a hall is ignored, not shown as the resident's hall", () => {
  const r = ask({ question: "barangay certification for first time jobseeker", barangayId: "dfa-iloilo" });
  assert.equal(r.type, "answer");
  if (r.type !== "answer") return;
  assert.equal(r.barangay, null);
  assert.equal(r.office, null);
});
