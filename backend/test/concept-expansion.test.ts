/**
 * Review-style check for the CONCEPTS table in retrieval.ts: paraphrases with no shared
 * vocabulary against the service they describe (e.g. "background check" for NBI clearance)
 * must resolve to the right service, and must never resurrect a question that isOutOfScope
 * correctly refuses — concept expansion only adds search terms, it never bypasses the guard.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ask } from "../src/lib/answer.js";

test("concept expansion finds services with no shared keywords", () => {
  const cases: Array<[string, string]> = [
    ["I need a background check for a new job", "nbi-clearance-regular"],
    ["I need a document showing I live in my neighborhood", "iloilo-barangay-clearance-personal"],
    ["My government ID stopped working and I need a new one", "philsys-national-id-replacement-damaged"],
  ];
  for (const [question, expected] of cases) {
    const r = ask({ question });
    assert.equal(r.type, "answer", `expected an answer for "${question}"`);
    if (r.type === "answer") assert.equal(r.service.id, expected, `for "${question}"`);
  }
});

test("a concept trigger word does not resurrect a question that is genuinely out of scope", () => {
  const r = ask({ question: "I need a background check from the police for a visa" });
  assert.equal(r.type, "nomatch");
});
