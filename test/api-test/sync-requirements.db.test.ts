// The real sync and the real test database. The point: old rows go, but never a document.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { LEGACY_REQUIREMENTS, REQUIREMENTS } from "@/prisma/requirementData";
import { syncRequirements } from "@/prisma/syncRequirements";
import { prisma } from "@/lib/prisma";
import { visibleTemplates } from "@/utils/category";
import { clearTestData, createCompanyUser, createDocument } from "@/test/support/test-data";

// test-data.ts imports the login helper, which Vitest cannot load. Nothing here logs in.
vi.mock("@/lib/currentUser", () => ({ getCurrentUser: vi.fn() }));

const OLD_WITH_DOCUMENT = { category: "food_beverage", name: "Food labeling compliance" };

async function putBackLegacyRows() {
  for (const old of LEGACY_REQUIREMENTS) {
    await prisma.requirementTemplate.upsert({
      where: { category_name: old },
      update: { retiredAt: null },
      create: { ...old, renewalPeriod: "yearly" },
    });
  }
}

beforeEach(async () => {
  await clearTestData();
  await putBackLegacyRows();
});

afterAll(async () => {
  await clearTestData();
  await putBackLegacyRows();
  await syncRequirements(prisma);
  await prisma.$disconnect();
});

describe("syncRequirements", () => {
  it("adds every real row with its authority and source", async () => {
    await syncRequirements(prisma);
    const rows = await prisma.requirementTemplate.findMany({ where: { authority: { not: null } } });
    expect(rows.length).toBe(REQUIREMENTS.length);
    expect(rows.every((row) => row.sourceUrl?.startsWith("https://"))).toBe(true);
  });

  it("deletes an old row nobody uses, and keeps an old row that has a document, retired", async () => {
    const user = await createCompanyUser("Sync Co", "food_beverage");
    const old = await prisma.requirementTemplate.findUniqueOrThrow({
      where: { category_name: OLD_WITH_DOCUMENT },
    });
    const doc = await createDocument(user.companyId!);
    await prisma.document.update({
      where: { id: doc.id },
      data: { requirementTemplateId: old.id },
    });

    const result = await syncRequirements(prisma);

    expect(result.retired).toBe(1);
    expect(result.deleted).toBe(LEGACY_REQUIREMENTS.length - 1);
    const kept = await prisma.requirementTemplate.findUniqueOrThrow({ where: { id: old.id } });
    expect(kept.retiredAt).not.toBeNull();
    // The document still points at its item: nothing the user confirmed was lost.
    const same = await prisma.document.findUniqueOrThrow({ where: { id: doc.id } });
    expect(same.requirementTemplateId).toBe(old.id);
    // The rest of the old rows are gone.
    const left = await prisma.requirementTemplate.count({
      where: { OR: LEGACY_REQUIREMENTS.map((o) => ({ category: o.category, name: o.name })) },
    });
    expect(left).toBe(1);
  });

  it("is safe to run again: the second run changes nothing", async () => {
    await syncRequirements(prisma);
    const before = await prisma.requirementTemplate.count();
    const again = await syncRequirements(prisma);
    expect(again.deleted).toBe(0);
    expect(again.retired).toBe(0);
    expect(await prisma.requirementTemplate.count()).toBe(before);
  });

  it("leaves a row an admin added alone", async () => {
    await prisma.requirementTemplate.create({
      data: { category: "food_beverage", name: "Admin added item", renewalPeriod: "yearly" },
    });
    await syncRequirements(prisma);
    expect(await prisma.requirementTemplate.count({ where: { name: "Admin added item" } })).toBe(1);
    await prisma.requirementTemplate.deleteMany({ where: { name: "Admin added item" } });
  });
});

describe("visibleTemplates", () => {
  it("hides a retired item from a company without a document on it, and shows it to one with", async () => {
    const withDoc = await createCompanyUser("Has Document", "food_beverage");
    const without = await createCompanyUser("No Document", "food_beverage");
    const old = await prisma.requirementTemplate.findUniqueOrThrow({
      where: { category_name: OLD_WITH_DOCUMENT },
    });
    const doc = await createDocument(withDoc.companyId!);
    await prisma.document.update({
      where: { id: doc.id },
      data: { requirementTemplateId: old.id },
    });
    await syncRequirements(prisma);

    const seenBy = async (companyId: number) =>
      (
        await prisma.requirementTemplate.findMany({
          where: visibleTemplates("food_beverage", companyId),
        })
      ).map((row) => row.name);

    expect(await seenBy(withDoc.companyId!)).toContain(OLD_WITH_DOCUMENT.name);
    expect(await seenBy(without.companyId!)).not.toContain(OLD_WITH_DOCUMENT.name);
    // Both still see the real items and the universal ones.
    expect(await seenBy(without.companyId!)).toContain(
      "Written own-check programme and risk analysis (egenkontrol)",
    );
    expect(await seenBy(without.companyId!)).toContain(
      "Workplace risk assessment, APV (if you have employees)",
    );
  });
});
