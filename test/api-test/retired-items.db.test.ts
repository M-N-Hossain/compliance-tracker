// Retired checklist items: hidden from new checklists, the AI and the company step, yet still
// usable by a company that already has a document on them. Real routes, real test database.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as approve } from "@/app/api/admin/pending/[id]/route";
import { POST as createCompany } from "@/app/api/company/route";
import { PATCH } from "@/app/api/documents/[id]/route";
import { POST as upload } from "@/app/api/documents/route";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { scriptGeminiAnswer } from "@/test/support/fakes/gemini";
import { useFakeR2 } from "@/test/support/fakes/r2";
import {
  clearTestData,
  createCompanyUser,
  createDocument,
  createTemplate,
  createUserWithoutCompany,
  logInAs,
} from "@/test/support/test-data";

vi.mock("@/lib/currentUser", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/gemini", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/gemini")>()),
  generateWithRetry: vi.fn(),
}));

// Synthetic data only.
const CATEGORY = "retire_test_category";
const ACTIVE = "Active item";
const OLD = "Retired item";

const paramsFor = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });

function patch(documentId: number, templateId: number | null) {
  return PATCH(
    new Request(`http://localhost/api/documents/${documentId}`, {
      method: "PATCH",
      body: JSON.stringify({
        certificateType: "Some certificate",
        expiryDate: null,
        requirementTemplateId: templateId,
      }),
    }),
    paramsFor(documentId),
  );
}

let retired: Awaited<ReturnType<typeof createTemplate>>;

beforeEach(async () => {
  await clearTestData();
  vi.restoreAllMocks();
  useFakeR2();
  await createTemplate(CATEGORY, ACTIVE);
  retired = await createTemplate(CATEGORY, OLD);
  await prisma.requirementTemplate.update({
    where: { id: retired.id },
    data: { retiredAt: new Date() },
  });
});

afterEach(() => vi.restoreAllMocks());

afterAll(async () => {
  await clearTestData();
  await prisma.requirementTemplate.deleteMany({ where: { category: CATEGORY } });
  await prisma.$disconnect();
});

describe("confirming a document against a retired item", () => {
  it("refuses it for a company that has no document on it", async () => {
    const user = await createCompanyUser("No History Co", CATEGORY);
    logInAs(user);
    const doc = await createDocument(user.companyId!);

    expect((await patch(doc.id, retired.id)).status).toBe(400);
  });

  // The dropdown offers the item to this company, so the server must accept what it offers.
  it("accepts it on a second document of a company that already holds it", async () => {
    const user = await createCompanyUser("History Co", CATEGORY);
    logInAs(user);
    const first = await createDocument(user.companyId!);
    await prisma.document.update({
      where: { id: first.id },
      data: { requirementTemplateId: retired.id },
    });
    const second = await createDocument(user.companyId!);

    expect((await patch(second.id, retired.id)).status).toBe(200);
  });
});

describe("the AI match on upload", () => {
  it("does not suggest a retired item", async () => {
    logInAs(await createCompanyUser("Upload Co", CATEGORY));
    scriptGeminiAnswer({
      certificateType: "Old certificate",
      expiryDate: "2027-03-31",
      matchedTemplate: OLD,
    });

    const formData = new FormData();
    formData.set("file", new File(["%PDF-1.4 fake"], "certificate.pdf"));
    const res = await upload(
      new Request("http://localhost/api/documents", { method: "POST", body: formData }),
    );

    expect(res.status).toBe(201);
    expect((await res.json()).extracted.matchedTemplateId).toBeNull();
  });
});

describe("the company step", () => {
  it("refuses a category that has only retired items", async () => {
    const user = await createUserWithoutCompany("retired-only@example.test");
    vi.mocked(auth as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      user: { id: String(user.id) },
    });
    await prisma.requirementTemplate.update({
      where: { category_name: { category: CATEGORY, name: ACTIVE } },
      data: { retiredAt: new Date() },
    });

    const res = await createCompany(
      new Request("http://localhost/api/company", {
        method: "POST",
        body: JSON.stringify({
          name: "Retired Only Co",
          description: "A company in a category that has no active items.",
          category: CATEGORY,
        }),
      }),
    );

    expect(res.status).toBe(400);
  });
});

describe("approving a request that matches a retired item", () => {
  it("brings the item back, so companies see it again", async () => {
    const admin = await createUserWithoutCompany("admin-retire@example.test", true);
    logInAs(admin);
    const owner = await createCompanyUser("Asking Co", CATEGORY);
    const doc = await createDocument(owner.companyId!);
    const pending = await prisma.pendingRequirement.create({
      data: {
        name: OLD,
        category: CATEGORY,
        sourceCompanyId: owner.companyId!,
        documentId: doc.id,
      },
    });

    const res = await approve(
      new Request(`http://localhost/api/admin/pending/${pending.id}`, {
        method: "POST",
        body: JSON.stringify({
          action: "approve",
          name: OLD,
          scope: "category",
          renewalPeriod: "yearly",
        }),
      }),
      paramsFor(pending.id),
    );

    expect(res.status).toBe(200);
    const row = await prisma.requirementTemplate.findUniqueOrThrow({ where: { id: retired.id } });
    expect(row.retiredAt).toBeNull();
  });
});
