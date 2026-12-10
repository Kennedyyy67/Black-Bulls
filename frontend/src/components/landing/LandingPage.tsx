import { useRef } from "react";
import { useSession } from "../../lib/session";
import { useScrollReveal } from "../../lib/useScrollReveal";
import { TopBar } from "./TopBar";
import { LandingHeader } from "./LandingHeader";
import { SecondaryNav } from "./SecondaryNav";
import { HeroSection } from "./HeroSection";
import { WeatherStrip } from "./WeatherStrip";
import { ProblemSection } from "./ProblemSection";
import { FeaturesSection } from "./FeaturesSection";
import { AboutSection } from "./AboutSection";
import { TourSection } from "./TourSection";
import { WalkthroughSection } from "./WalkthroughSection";
import { ServiceDirectory } from "./ServiceDirectory";
import { ClosingSection } from "./ClosingSection";
import { LandingFooter } from "./LandingFooter";
import "./landing-sections.css";
import "./landing-motion.css";
import "./liquid.css";
import "./landing-theme.css";
import "./about.css";
import "./tour.css";
import { useTopBarText } from "./text";

export default function LandingPage() {
  const { user } = useSession();
  const signedIn = Boolean(user);
  const main = useRef<HTMLElement>(null);
  useScrollReveal(main);
  const tb = useTopBarText();

  return (
    <>
      <div className="landing" id="top">
        <a className="landing-skip" href="#main">{tb.skip}</a>
        <div className="scroll-progress" aria-hidden="true" />
        <TopBar />
        <LandingHeader signedIn={signedIn} />
        <SecondaryNav />
        <main ref={main} id="main" tabIndex={-1}>
          <HeroSection />
          <WeatherStrip />
          <div className="landing-sections">
            <ProblemSection />
            <FeaturesSection />
            <AboutSection />
            <TourSection />
            <WalkthroughSection />
            <ServiceDirectory />
            <ClosingSection />
          </div>
        </main>
        <LandingFooter signedIn={signedIn} />
      </div>
    </>
  );
}
