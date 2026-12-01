import type { RefObject } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Load scroll effects separately so the landing content renders first.
export default function LandingMotion({ scope }: { scope: RefObject<HTMLDivElement | null> }) {
  useGSAP(() => {
    const motion = gsap.matchMedia();

    motion.add("(prefers-reduced-motion: no-preference)", () => {
      const title = scope.current?.querySelector(".problem-main h2");
      if (!title) return;
      gsap.from(title.querySelectorAll("span"), {
        color: "var(--muted)",
        stagger: 0.18,
        ease: "none",
        scrollTrigger: { trigger: title, start: "top 88%", end: "center 46%", scrub: true },
      });
    });

    motion.add("(min-width: 1000px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)", () => {
      const stops = gsap.utils.toArray<HTMLElement>(".journey-stop", scope.current);
      const last = stops.at(-1);
      if (!last) return;

      stops.slice(0, -1).forEach((stop, index) => {
        const top = 148 + index * 14;
        ScrollTrigger.create({
          trigger: stop,
          start: `top top+=${top}`,
          endTrigger: last,
          end: "top top+=176",
          pin: true,
          pinSpacing: false,
          invalidateOnRefresh: true,
        });
        gsap.to(stop.firstElementChild, {
          scale: 0.96,
          transformOrigin: "center top",
          ease: "none",
          scrollTrigger: { trigger: stops[index + 1], start: "top 80%", end: `top top+=${top + 14}`, scrub: true },
        });
      });
    });

    return () => motion.revert();
  }, { scope });

  return null;
}
