import type { AnswerData } from "../AnswerCard";
import type { Office } from "../../lib/types";

/**
 * The guided walk-through of one answer, in the order a resident lives it:
 * learn what it is, gather what to bring, set the money aside, travel there,
 * then follow what happens at the counter.
 */
export const GUIDE_STEPS = [
  { key: "about", label: "About" },
  { key: "bring", label: "What to bring" },
  { key: "fees", label: "Fees" },
  { key: "go", label: "Go there" },
  { key: "office", label: "At the office" },
] as const;

export type GuideStepKey = (typeof GUIDE_STEPS)[number]["key"];

/** The step index that means every step is finished. */
export const GUIDE_DONE = GUIDE_STEPS.length;

/** How an answer is shown in the chat: the first-time choice, the full card, or the step-by-step guide. */
export type AnswerView = "choose" | "full" | "guide";

/** Where a resident is in the guide; kept on the answer so it survives closing the sheet and reloads. */
export interface GuideProgress {
  step: number;
  /** label of the fee option they plan to pay */
  fee?: string;
}

/** Online services have no trip, so their "Go there" step becomes applying on the portal. */
export function stepLabel(key: GuideStepKey, online: boolean): string {
  if (online && key === "go") return "Apply online";
  if (online && key === "office") return "What happens next";
  return GUIDE_STEPS.find((s) => s.key === key)!.label;
}

/** The office the resident travels to: their own barangay hall when one applies, else the matched office. */
export function guideOffice(data: AnswerData): Office | null {
  const o = data.barangay ?? data.office;
  return o && o.kind !== "online" ? o : null;
}

export const isOnline = (data: AnswerData) => data.office?.kind === "online";
