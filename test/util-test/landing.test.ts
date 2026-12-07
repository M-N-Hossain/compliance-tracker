import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { REQUIREMENTS } from "@/prisma/requirementData";
import { BUSINESS_TYPES, exampleRows, isPlainLeftClick, NAV_SECTIONS } from "@/utils/landing";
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
  // Plain data, so it can be imported without touching a database.
  const namesIn = (category: string) =>
    REQUIREMENTS.filter((row) => row.category === category).map((row) => row.name);

  it("has the five business types", () => {
    expect(BUSINESS_TYPES.map((type) => type.category).sort()).toEqual([
      "data_collecting_service",
      "digital_service",
      "food_beverage",
      "installation_trade",
      "physical_product",
    ]);
  });

  it("lists exactly the checklist items of each type, so the page never promises a different list", () => {
    for (const type of BUSINESS_TYPES) {
      expect([...type.items].sort()).toEqual(namesIn(type.category).sort());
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

describe("isPlainLeftClick", () => {
  // A left click with nothing held down and nobody else having handled it.
  const plain = {
    button: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
  };

  it("takes over an ordinary left click", () => {
    expect(isPlainLeftClick(plain)).toBe(true);
  });

  it("leaves a click with a modifier key to the browser (new tab, new window, download)", () => {
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"] as const) {
      expect(isPlainLeftClick({ ...plain, [key]: true }), key).toBe(false);
    }
  });

  it("leaves a middle or right click to the browser", () => {
    expect(isPlainLeftClick({ ...plain, button: 1 })).toBe(false);
    expect(isPlainLeftClick({ ...plain, button: 2 })).toBe(false);
  });

  it("leaves a click that something else already handled", () => {
    expect(isPlainLeftClick({ ...plain, defaultPrevented: true })).toBe(false);
  });
});
