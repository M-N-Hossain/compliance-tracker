import { describe, expect, it } from "vitest";
import { LEGACY_REQUIREMENTS, REQUIREMENTS } from "@/prisma/requirementData";

describe("the requirement list", () => {
  it("holds the 25 requirements the spec promises", () => {
    expect(REQUIREMENTS).toHaveLength(25);
  });
});

describe("requirement data", () => {
  it("has no two rows with the same category and name, which the upsert key would merge", () => {
    const keys = REQUIREMENTS.map((row) => `${row.category}|${row.name}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("names an authority and an https source page for every row", () => {
    for (const row of REQUIREMENTS) {
      expect(row.authority.trim(), row.name).not.toBe("");
      expect(row.sourceUrl, row.name).toMatch(/^https:\/\/[^\s]+$/);
      expect(row.renewalPeriod.trim(), row.name).not.toBe("");
    }
  });

  it("covers the universal category and the five business types", () => {
    const categories = new Set(REQUIREMENTS.map((row) => row.category));
    expect([...categories].sort()).toEqual([
      "data_collecting_service",
      "digital_service",
      "food_beverage",
      "general",
      "installation_trade",
      "physical_product",
    ]);
  });

  it("keeps every old dummy row out of the new data", () => {
    const keys = new Set(REQUIREMENTS.map((row) => `${row.category}|${row.name}`));
    expect(LEGACY_REQUIREMENTS).toHaveLength(14);
    for (const old of LEGACY_REQUIREMENTS) {
      expect(keys.has(`${old.category}|${old.name}`), old.name).toBe(false);
    }
  });
});
