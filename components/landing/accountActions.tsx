import Link from "next/link";

export default function AccountActions({
  loggedIn,
  center,
}: {
  loggedIn: boolean;
  center?: boolean;
}) {
  const primary =
    "bg-brand hover:bg-brand-dark inline-flex min-h-11 items-center rounded-lg px-5 font-medium text-white";

  return (
    <div className={`flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
      {loggedIn ? (
        <Link href="/dashboard" className={primary}>
          Go to dashboard
        </Link>
      ) : (
        <>
          <Link href="/register" className={primary}>
            Create an account
          </Link>
          <Link
            href="/login"
            className="border-field text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border bg-white px-5 font-medium"
          >
            Log in
          </Link>
        </>
      )}
    </div>
  );
}
