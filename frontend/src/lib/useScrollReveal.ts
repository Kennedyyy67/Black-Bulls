import { useEffect, type RefObject } from "react";

/** elements that fade and rise into place the first time they scroll into view */
const TARGETS = [
  ".chapter-heading",
  ".problem-main",
  ".problem-list > li",
  ".capability",
  ".question-strip",
  ".about-band h2",
  ".about-stats > li",
  ".about-prose > div",
  ".about-principles > li",
  ".journey-intro",
  ".directory-popular",
  ".directory",
  ".closing-panel",
].join(",");

const MAX_STEPS = 3;

/**
 * Scroll-triggered reveals with one shared IntersectionObserver (no scroll listeners, no animation library).
 * Only opacity and transform change, so the browser animates them on the compositor. The hidden starting
 * state exists only after this runs and only when the visitor allows motion, so no-JS and reduced-motion
 * visitors always see everything.
 */
export function useScrollReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = root.current;
    if (!scope || typeof IntersectionObserver === "undefined") return;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;

    const pending = new Set<HTMLElement>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          io.unobserve(el);
          el.setAttribute("data-in", "");
          // drop the reveal rules afterwards so a long stagger delay never lingers on hover transitions
          const done = () => { el.removeAttribute("data-reveal"); el.removeAttribute("data-in"); el.style.removeProperty("--reveal-i"); pending.delete(el); };
          el.addEventListener("transitionend", (e) => { if (e.target === el) done(); });
          window.setTimeout(done, 1200);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    scope.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
      const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.matches(TARGETS)) : [el];
      el.style.setProperty("--reveal-i", String(Math.min(siblings.indexOf(el), MAX_STEPS)));
      el.setAttribute("data-reveal", "");
      pending.add(el);
      io.observe(el);
    });

    return () => {
      io.disconnect();
      pending.forEach((el) => { el.removeAttribute("data-reveal"); el.removeAttribute("data-in"); });
    };
  }, [root]);
}
