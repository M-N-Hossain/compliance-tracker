import Link from "next/link";

const POINTS = [
  "A checklist built for your business type",
  "Upload a certificate, we read the dates",
  "You confirm every date the AI suggests",
];

// The split-screen frame for login, sign-up, verify and company setup.
// topRight holds the one control a screen needs up there, such as "Sign out".
export default function AuthShell({
  children,
  topRight,
}: {
  children: React.ReactNode;
  topRight?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row">
      <aside className="bg-brand flex flex-col justify-between gap-10 px-6 py-5 text-white lg:w-5/12 lg:px-12 lg:py-14">
        <Link href="/" className="text-[17px] font-semibold">
          Compliance Tracker
        </Link>
        {/* Only on wide screens: on a phone the form should come first. */}
        <div className="hidden max-w-md flex-col gap-5 lg:flex">
          <p className="text-4xl leading-tight font-semibold">
            Know which certificates expire, before an inspector asks.
          </p>
          <ul className="text-brand-soft flex flex-col gap-3">
            {POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
        <p className="text-brand-line hidden text-sm lg:block">
          Your documents stay in a private bucket.
        </p>
      </aside>

      <div className="flex flex-1 flex-col">
        {topRight && <div className="flex justify-end px-6 pt-5">{topRight}</div>}
        <main className="flex flex-1 items-center justify-center px-6 py-10">{children}</main>
      </div>
    </div>
  );
}
