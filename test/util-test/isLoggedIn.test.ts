import { redirect } from "next/navigation";
import { afterEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/auth";
import { isLoggedIn } from "@/lib/isLoggedIn";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

// auth has several call shapes. These tests only use the one without arguments.
const mockedAuth = vi.mocked(auth as unknown as () => Promise<unknown>);

describe("isLoggedIn", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    mockedAuth.mockReset();
  });

  it("treats a session that cannot be read as logged out", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockedAuth.mockRejectedValue(new Error("bad auth setup"));

    await expect(isLoggedIn()).resolves.toBe(false);
  });

  // Next.js steers rendering with thrown errors. redirect() is a real one of that kind.
  it("passes on an error that belongs to Next.js", async () => {
    mockedAuth.mockImplementation(async () => redirect("/login"));

    await expect(isLoggedIn()).rejects.toThrow("NEXT_REDIRECT");
  });
});
