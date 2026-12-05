import { unstable_rethrow } from "next/navigation";
import { auth } from "@/auth";

// For public pages that only choose which buttons to show. Protected pages and routes
// must keep using getCurrentUser, which reads the database.
export async function isLoggedIn(): Promise<boolean> {
  try {
    const session = await auth();
    return !!session?.user;
  } catch (error) {
    // Next.js signals "render this on each request" by throwing. Swallowing that
    // could freeze the page at build time.
    unstable_rethrow(error);
    console.error("Reading the session failed:", (error as Error)?.name);
    return false;
  }
}
