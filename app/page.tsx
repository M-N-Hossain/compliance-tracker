import CertificateStages from "@/components/landing/certificateStages";
import FolderVsChecklist from "@/components/landing/folderVsChecklist";
import Hero from "@/components/landing/hero";
import LandingHeader from "@/components/landing/landingHeader";
import { isLoggedIn } from "@/lib/isLoggedIn";
import { exampleRows } from "@/utils/landing";

export default async function LandingPage() {
  const loggedIn = await isLoggedIn();
  const rows = exampleRows(new Date());
  const [, , expiringSoon] = rows;

  return (
    // globals.css never hands the loaded Plex fonts to Tailwind. Applied here only,
    // because changing the other screens is outside spec 008.
    <div className="font-(family-name:--font-plex-sans) [--font-mono:var(--font-plex-mono)]">
      <LandingHeader loggedIn={loggedIn} />
      <main>
        <Hero loggedIn={loggedIn} />
        <CertificateStages certificate={expiringSoon} />
        <FolderVsChecklist rows={rows} />
      </main>
    </div>
  );
}
