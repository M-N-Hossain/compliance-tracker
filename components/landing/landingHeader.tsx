import Link from "next/link";
import { NAV_SECTIONS } from "@/utils/landing";
import MobileMenu from "./mobileMenu";
import SectionLink from "./sectionLink";

export default function LandingHeader({ loggedIn }: { loggedIn: boolean }) {
  return (
    // Sticky, so the links stay in reach while reading. The sections have scroll-mt-20
    // so their headings stop below this bar instead of under it.
    <header className="border-line sticky top-0 z-10 border-b bg-white">
      <nav
        aria-label="Main"
        className="relative mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-6"
      >
        <SectionLink id="top" className="text-[17px] font-semibold">
          Compliance Tracker
        </SectionLink>

        <ul className="hidden items-center gap-1 md:flex">
          {NAV_SECTIONS.map(({ id, label }) => (
            <li key={id}>
              <SectionLink
                id={id}
                className="text-body hover:text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-md px-3"
              >
                {label}
              </SectionLink>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <MobileMenu sections={NAV_SECTIONS} />
          <Link
            href={loggedIn ? "/dashboard" : "/login"}
            className="border-line text-body hover:bg-canvas inline-flex min-h-11 items-center rounded-md border px-3.5"
          >
            {loggedIn ? "Go to dashboard" : "Log in"}
          </Link>
        </div>
      </nav>
    </header>
  );
}
