import { test } from "node:test";
import assert from "node:assert/strict";
import { ask } from "../src/lib/answer.js";
import { CASES, OUT_OF_SCOPE } from "./ask-eval-cases.js";
import { BLIND_CASES, BLIND_OUT_OF_SCOPE } from "./ask-eval-blind-cases.js";

test("every question in the accuracy set reaches the right service and intent", () => {
  const wrong: string[] = [];
  for (const [q, expected, intent] of CASES) {
    const r = ask({ question: q });
    const got = r.type === "answer" ? r.service.id : `(${r.type})`;
    if (got !== expected) wrong.push(`"${q}": wanted ${expected}, got ${got}`);
    else if (intent && r.intent !== intent) wrong.push(`"${q}": wanted intent ${intent}, got ${r.intent}`);
  }
  assert.deepEqual(wrong, []);
});

test("services GovPath does not cover are refused, not answered with a nearby service", () => {
  const answered = OUT_OF_SCOPE.filter((q) => ask({ question: q }).type !== "nomatch");
  assert.deepEqual(answered, []);
});

test("blind-written questions that mention one document while asking about another reach the right service", () => {
  const wrong: string[] = [];
  for (const [q, expected] of BLIND_CASES) {
    const r = ask({ question: q });
    const got = r.type === "answer" ? r.service.id : `(${r.type})`;
    if (got !== expected) wrong.push(`"${q}": wanted ${expected}, got ${got}`);
  }
  assert.deepEqual(wrong, []);
});

test("blind-written questions about uncovered services are refused even when they name a covered document", () => {
  const answered = BLIND_OUT_OF_SCOPE.filter((q) => ask({ question: q }).type !== "nomatch");
  assert.deepEqual(answered, []);
});
