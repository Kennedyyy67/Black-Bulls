import { useSession } from "../../lib/session";
import { LandingHeader } from "./LandingHeader";
import { HeroSection } from "./HeroSection";
import { ProblemSection } from "./ProblemSection";
import { FeaturesSection } from "./FeaturesSection";
import { WalkthroughSection } from "./WalkthroughSection";
import { ServiceDirectory } from "./ServiceDirectory";
import { ClosingSection } from "./ClosingSection";
import { LandingFooter } from "./LandingFooter";
import "./landing-sections.css";

export default function LandingPage() {
  const { user } = useSession();
  const signedIn = Boolean(user);

  return (
    <div className="landing" id="top">
      <LandingHeader signedIn={signedIn} />
      <main>
        <HeroSection />
        <div className="landing-sections">
          <ProblemSection />
          <FeaturesSection />
          <WalkthroughSection />
          <ServiceDirectory />
          <ClosingSection />
        </div>
      </main>
      <LandingFooter signedIn={signedIn} />
    </div>
  );
}
