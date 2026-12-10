import { useEffect, useLayoutEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { useHeroText } from "./landing/text";
import "../styles/ask-loader.css";

const JEEP = "/images/philippine-jeepney.webp";
const JEEP_STILL = "/images/philippine-jeepney-still.webp";

/** How long the jeep takes to drive the bar, plus the hold and the fade out. Keep in step with ask-loader.css. */
const DRIVE_MS = 1650;
const EXIT_MS = 380;

/**
 * The short hand-off from the landing page to the chat: the GovPath mark, then a jeepney
 * drives the progress bar. While it is up, the chat's own entrance waits (html.ask-intro),
 * so the starter cards rise in as the loader lifts.
 */
export function AskLoader({ onDone }: { onDone: () => void }) {
  const h = useHeroText();
  const [leaving, setLeaving] = useState(false);
  const [animated, setAnimated] = useState(false);

  // set before any page effect runs, so the chat can tell the loader is up (see whenIntroDone)
  useLayoutEffect(() => document.documentElement.classList.add("ask-intro"), []);

  useEffect(() => {
    // the still frame shows straight away; the moving one swaps in once it has loaded
    const img = new Image();
    img.onload = () => setAnimated(true);
    img.src = JEEP;

    const root = document.documentElement;
    root.classList.add("ask-intro");
    let exit: number | undefined;
    const drive = window.setTimeout(async () => {
      await document.fonts?.ready; // don't lift onto a page still swapping fonts
      setLeaving(true);
      root.classList.remove("ask-intro");
      exit = window.setTimeout(onDone, EXIT_MS);
    }, DRIVE_MS);
    return () => {
      window.clearTimeout(drive);
      window.clearTimeout(exit);
      root.classList.remove("ask-intro");
      img.onload = null;
    };
  }, [onDone]);

  return (
    <div className={`ask-loader ${leaving ? "is-leaving" : ""}`} role="status" aria-label={h.opening}>
      <div className="ask-loader-inner">
        <div className="ask-loader-logo" aria-hidden="true">
          <LogoMark size={56} />
          <span>GovPath</span>
        </div>
        <div className="ask-loader-road" aria-hidden="true">
          <div className="ask-loader-fill">
            <img className="ask-loader-jeep" src={animated ? JEEP : JEEP_STILL} alt="" width="486" height="225" />
          </div>
        </div>
        <p className="ask-loader-text">{h.gettingReady}</p>
      </div>
    </div>
  );
}
