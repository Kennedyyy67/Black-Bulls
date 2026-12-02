/**
 * Answer-accuracy report: runs every question in test/ask-eval-cases.ts through ask() and lists the misses.
 *
 *   npm run ask-eval --workspace backend
 */
import { ask } from "../src/lib/answer.js";
import { CASES as CORE_CASES, OUT_OF_SCOPE as CORE_OUT } from "../test/ask-eval-cases.js";
import { BLIND_CASES, BLIND_OUT_OF_SCOPE } from "../test/ask-eval-blind-cases.js";

const CASES = [...CORE_CASES, ...BLIND_CASES.map(([q, id]): [string, string, null] => [q, id, null])];
const OUT_OF_SCOPE = [...CORE_OUT, ...BLIND_OUT_OF_SCOPE];

let service = 0;
let intent = 0;
let intentChecked = 0;
let inAlternatives = 0;
const misses: string[] = [];
for (const [q, expected, wantIntent] of CASES) {
  const r = ask({ question: q });
  const got = r.type === "answer" ? r.service.id : `(${r.type})`;
  if (got === expected) service++;
  else {
    if (r.type === "answer" && r.alternatives.some((a) => a.id === expected)) inAlternatives++;
    misses.push(`  ✗ "${q}"\n      wanted ${expected}, got ${got}`);
  }
  if (wantIntent) {
    intentChecked++;
    if (r.intent === wantIntent) intent++;
    else misses.push(`  ~ "${q}"\n      wanted intent ${wantIntent}, got ${r.intent}`);
  }
}
const wrongRefusals = OUT_OF_SCOPE.filter((q) => ask({ question: q }).type !== "nomatch");
console.log(misses.join("\n"));
console.log(`\nRight service: ${service}/${CASES.length} (${((100 * service) / CASES.length).toFixed(1)}%)${inAlternatives ? `; ${inAlternatives} more offered as "Did you mean"` : ""}`);
console.log(`Right intent:  ${intent}/${intentChecked}`);
console.log(`Out of scope refused: ${OUT_OF_SCOPE.length - wrongRefusals.length}/${OUT_OF_SCOPE.length}${wrongRefusals.length ? ` — answered instead: ${wrongRefusals.map((q) => `"${q}"`).join(", ")}` : ""}`);
