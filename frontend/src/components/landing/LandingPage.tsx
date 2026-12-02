import { useRef } from "react";
import { useSession } from "../../lib/session";
import { LanguageProvider } from "../../lib/i18n";
import { useScrollReveal } from "../../lib/useScrollReveal";
import { TopBar } from "./TopBar";
import { LandingHeader } from "./LandingHeader";
import { SecondaryNav } from "./SecondaryNav";
import { HeroSection } from "./HeroSection";
import { WeatherStrip } from "./WeatherStrip";
import { ProblemSection } from "./ProblemSection";
import { FeaturesSection } from "./FeaturesSection";
import { TrustSection } from "./TrustSection";
import { WalkthroughSection } from "./WalkthroughSection";
import { ServiceDirectory } from "./ServiceDirectory";
import { ClosingSection } from "./ClosingSection";
import { LandingFooter } from "./LandingFooter";
import { ChatWidget } from "./ChatWidget";
import "./landing-sections.css";
import "./landing-motion.css";

export default function LandingPage() {
  const { user } = useSession();
  const signedIn = Boolean(user);
  const main = useRef<HTMLElement>(null);
  useScrollReveal(main);

  return (
    <LanguageProvider>
      <div className="landing" id="top">
        <div className="scroll-progress" aria-hidden="true" />
        <TopBar />
        <LandingHeader signedIn={signedIn} />
        <SecondaryNav />
        <main ref={main}>
          <HeroSection />
          <WeatherStrip />
          <div className="landing-sections">
            <ProblemSection />
            <FeaturesSection />
            <TrustSection />
            <WalkthroughSection />
            <ServiceDirectory />
            <ClosingSection />
          </div>
        </main>
        <LandingFooter signedIn={signedIn} />
        <ChatWidget />
      </div>
    </LanguageProvider>
  );
}
