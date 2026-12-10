import { useEffect, useRef, useState, type RefObject } from "react";
import { useMediaQuery } from "../../lib/useMediaQuery";

/**
 * The hero's phone demo: a resident asks GovPath a question, ticks what to bring,
 * and gets routed to the office. One loop runs about 13 seconds.
 */

/** the question the demo types, in the picked language */
export const DEMO_QUESTIONS = {
  en: "How much is a PSA birth certificate?",
  fil: "Magkano ang PSA birth certificate?",
  hil: "Pila ang PSA birth certificate?",
} as const;

const PHASES = ["idle", "typing", "sent", "thinking", "answer", "routing", "routed"] as const;
export type DemoPhase = (typeof PHASES)[number];

export interface DemoState {
  phase: DemoPhase;
  /** what has been typed into the question box so far */
  typed: string;
  /** how many requirements are ticked */
  ticks: number;
  /** what the finger is over (a data-touch key), and a count that bumps on every tap */
  finger: { to: string | null; tap: number };
  /** the screen fades out before the loop starts again */
  fading: boolean;
}

export const REQUIREMENT_COUNT = 3;

const START: DemoState = { phase: "idle", typed: "", ticks: 0, finger: { to: null, tap: 0 }, fading: false };
/** what people who turn off motion see: the finished result, still */
const FINISHED: DemoState = { phase: "routed", typed: "", ticks: REQUIREMENT_COUNT, finger: { to: null, tap: 0 }, fading: false };

/** true once the demo has reached a phase */
export const reached = (state: DemoState, phase: DemoPhase) => PHASES.indexOf(state.phase) >= PHASES.indexOf(phase);

/** Runs the demo while the phones are on screen, and restarts it when they come back into view. */
export function useHeroDemo(root: RefObject<HTMLElement | null>, question: string): DemoState {
  // read when the demo types, so a language switch takes effect on the next loop without restarting it
  const questionRef = useRef(question);
  questionRef.current = question;
  const reduce = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [state, setState] = useState<DemoState>(reduce ? FINISHED : START);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    io.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [root]);

  useEffect(() => {
    if (reduce) {
      setState(FINISHED);
      return;
    }
    if (!visible) return;
    const abort = new AbortController();
    void play(setState, abort.signal, () => questionRef.current);
    return () => abort.abort();
  }, [visible, reduce]);

  return state;
}

async function play(set: (fn: (s: DemoState) => DemoState) => void, signal: AbortSignal, question: () => string) {
  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      const t = window.setTimeout(resolve, ms);
      signal.addEventListener("abort", () => {
        window.clearTimeout(t);
        reject(signal.reason);
      }, { once: true });
    });
  const patch = (p: Partial<DemoState>) => set((s) => ({ ...s, ...p }));
  const point = (to: string | null) => set((s) => ({ ...s, finger: { ...s.finger, to } }));
  const tap = () => set((s) => ({ ...s, finger: { ...s.finger, tap: s.finger.tap + 1 } }));
  /** move to a target, then tap it */
  const press = async (to: string) => {
    point(to);
    await wait(700);
    tap();
    await wait(220);
  };

  try {
    for (;;) {
      set(() => START);
      await wait(900);

      // ask
      await press("input");
      patch({ phase: "typing" });
      const q = question();
      for (let i = 1; i <= q.length; i++) {
        patch({ typed: q.slice(0, i) });
        await wait(45 + Math.random() * 40);
      }
      await wait(250);
      await press("send");
      patch({ phase: "sent", typed: "" });
      point(null);
      await wait(500);
      patch({ phase: "thinking" });
      await wait(1200);
      patch({ phase: "answer" });
      await wait(1100);

      // tick what to bring
      for (let i = 0; i < REQUIREMENT_COUNT; i++) {
        await press(`tick-${i}`);
        patch({ ticks: i + 1 });
        await wait(320);
      }

      // route, then hold on the result
      await press("route");
      patch({ phase: "routing" });
      await wait(450);
      point(null);
      patch({ phase: "routed" });
      await wait(3600);
      patch({ fading: true });
      await wait(500);
    }
  } catch {
    // stopped: the phones left the screen or the page unmounted
  }
}
