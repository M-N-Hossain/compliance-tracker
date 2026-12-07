import AiControl from "@/components/landing/aiControl";
import CertificateStages from "@/components/landing/certificateStages";
import ClosingCall from "@/components/landing/closingCall";
import FolderVsChecklist from "@/components/landing/folderVsChecklist";
import Hero from "@/components/landing/hero";
import HowItWorks from "@/components/landing/howItWorks";
import LandingHeader from "@/components/landing/landingHeader";
import WhoItHelps from "@/components/landing/whoItHelps";
import { isLoggedIn } from "@/lib/isLoggedIn";
import { exampleRows } from "@/utils/landing";

export default async function LandingPage() {
  const loggedIn = await isLoggedIn();
  const rows = exampleRows(new Date());
  const [, , expiringSoon] = rows;

  return (
    // globals.css never hands the loaded Plex fonts to Tailwind. Applied here only,
    // because changing the other screens is outside spec 008.
    <div
      id="top"
      tabIndex={-1}
      data-smooth-scroll
      className="font-(family-name:--font-plex-sans) [--font-mono:var(--font-plex-mono)] focus:outline-none"
    >
      <LandingHeader loggedIn={loggedIn} />
      <main>
        <Hero loggedIn={loggedIn} />
        <CertificateStages certificate={expiringSoon} />
        <FolderVsChecklist rows={rows} />
        <WhoItHelps />
        <HowItWorks />
        <AiControl />
        <ClosingCall loggedIn={loggedIn} />
      </main>
    </div>
  );
}
