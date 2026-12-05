import Link from "next/link";

export default function LandingHeader({ loggedIn }: { loggedIn: boolean }) {
  return (
    <header className="border-line border-b bg-white">
      <nav
        aria-label="Main"
        className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-6"
      >
        <span className="text-[17px] font-semibold">Compliance Tracker</span>
        <Link
          href={loggedIn ? "/dashboard" : "/login"}
          className="border-line text-body hover:bg-canvas inline-flex min-h-11 items-center rounded-md border px-3.5"
        >
          {loggedIn ? "Go to dashboard" : "Log in"}
        </Link>
      </nav>
    </header>
  );
}
