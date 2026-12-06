import { signOut } from "@/auth";
import AuthShell from "@/components/auth/authShell";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthShell
      topRight={
        // Same server action as the main header in 10b-5
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button
            type="submit"
            className="border-line text-body hover:bg-canvas min-h-11 rounded-md border bg-white px-3.5"
          >
            Sign out
          </button>
        </form>
      }
    >
      {children}
    </AuthShell>
  );
}
