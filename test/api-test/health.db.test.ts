// Calls the real route handler against the real test database.
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/health when the database is reachable", () => {
  // The stub comes after the import on purpose: the version must be read per request.
  it("answers 200 with the up body and the running version, and is not cached", async () => {
    vi.stubEnv("APP_VERSION", "test123");

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", database: "up", version: "test123" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("reports the version dev when APP_VERSION is not set", async () => {
    vi.stubEnv("APP_VERSION", undefined);

    const response = await GET();

    expect((await response.json()).version).toBe("dev");
  });
});
