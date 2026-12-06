import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BUSINESS_TYPES, exampleRows, NAV_SECTIONS } from "@/utils/landing";
import { getStatus } from "@/utils/status";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

describe("exampleRows", () => {
  // The second day puts the offsets on both sides of a new year.
  it.each(["2026-06-15T23:30:00Z", "2026-12-20T00:30:00Z"])(
    "dates the example from the given day, %s",
    (day) => {
      const now = new Date(day);
      const today = new Date(`${day.slice(0, 10)}T00:00:00Z`).getTime();
      const rows = exampleRows(now);

      const offsets = rows.map((row) =>
        row.expiryDate ? (row.expiryDate.getTime() - today) / MS_PER_DAY : null,
      );
      expect(offsets).toEqual([-32, null, 22, 283]);
      expect(rows.map((row) => row.status)).toEqual([
        "EXPIRED",
        "MISSING",
        "EXPIRING_SOON",
        "COVERED",
      ]);
      expect(rows[2].badge).toBe("22 days left");

      // The landing page must never disagree with the dashboard's rule.
      for (const row of rows) {
        expect(row.status).toBe(getStatus(row.expiryDate !== null, row.expiryDate, now).status);
      }
    },
  );
});

describe("BUSINESS_TYPES", () => {
  // Read as text, because importing the seed would run it against a database.
  const seed = readFileSync("prisma/seed.ts", "utf8");
  const templates = new Set(
    [...seed.matchAll(/category:\s*"([^"]+)",\s*name:\s*"([^"]+)"/g)].map((m) => `${m[1]}|${m[2]}`),
  );

  it("has the four business types, each listing only its own seed templates", () => {
    expect(BUSINESS_TYPES.map((type) => type.category).sort()).toEqual([
      "data_collecting_service",
      "digital_service",
      "food_beverage",
      "physical_product",
    ]);
    for (const type of BUSINESS_TYPES) {
      expect(type.items.length).toBeGreaterThan(0);
      for (const item of type.items) {
        expect(templates).toContain(`${type.category}|${item}`);
      }
    }
  });
});

describe("NAV_SECTIONS", () => {
  const source = [
    "app/page.tsx",
    ...[
      "certificateStages",
      "folderVsChecklist",
      "whoItHelps",
      "howItWorks",
      "aiControl",
      "closingCall",
    ].map((name) => `components/landing/${name}.tsx`),
  ]
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");

  it("has a section with the same id on the page for every header link", () => {
    for (const { id } of NAV_SECTIONS) {
      expect(source, id).toContain(`id="${id}"`);
    }
  });

  it("has a unique id for every link", () => {
    const ids = NAV_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has the top and closing targets that the brand link and the page end use", () => {
    expect(source).toContain('id="top"');
    expect(source).toContain('id="get-started"');
  });
});
