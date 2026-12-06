// The real route and the real test database. File storage is the in-memory fake, so a test can
// see whether the file really left it. The login is replaced, as in the other database tests.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "@/app/api/documents/[id]/route";
import { prisma } from "@/lib/prisma";
import { r2 } from "@/lib/r2";
import { useFakeR2 } from "@/test/support/fakes/r2";
import {
  clearTestData,
  createCompanyUser,
  createDocument,
  createUserWithoutCompany,
  logInAs,
} from "@/test/support/test-data";

vi.mock("@/lib/currentUser", () => ({ getCurrentUser: vi.fn() }));

const paramsFor = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });
const remove = (id: number | string) =>
  DELETE(new Request(`http://localhost/api/documents/${id}`, { method: "DELETE" }), paramsFor(id));

// Synthetic data only.
let files: Map<string, unknown>;
let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  await clearTestData();
  vi.restoreAllMocks();
  files = useFakeR2();
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(async () => {
  await clearTestData();
  await prisma.$disconnect();
});

// A document with its file already in the fake storage.
async function documentWithFile(companyId: number) {
  const doc = await createDocument(companyId);
  files.set(doc.fileUrl, "pdf bytes");
  return doc;
}

describe("DELETE /api/documents/:id", () => {
  it("removes the file from storage and the record from the database", async () => {
    const user = await createCompanyUser("Delete Co", "test_category");
    logInAs(user);
    const doc = await documentWithFile(user.companyId!);

    const res = await remove(doc.id);

    expect(res.status).toBe(200);
    expect(files.has(doc.fileUrl)).toBe(false);
    expect(await prisma.document.findUnique({ where: { id: doc.id } })).toBeNull();
  });

  it("removes a request that still waits for an admin, because it only existed for this document", async () => {
    const user = await createCompanyUser("Pending Co", "test_category");
    logInAs(user);
    const doc = await documentWithFile(user.companyId!);
    await prisma.pendingRequirement.create({
      data: {
        name: "Unusual permit",
        category: "test_category",
        sourceCompanyId: user.companyId!,
        documentId: doc.id,
      },
    });

    expect((await remove(doc.id)).status).toBe(200);
    expect(await prisma.pendingRequirement.count()).toBe(0);
  });

  it("keeps a request an admin already decided, as a record, with its link cleared", async () => {
    const user = await createCompanyUser("Decided Co", "test_category");
    logInAs(user);
    const doc = await documentWithFile(user.companyId!);
    const decided = await prisma.pendingRequirement.create({
      data: {
        name: "Decided permit",
        category: "test_category",
        sourceCompanyId: user.companyId!,
        documentId: doc.id,
        status: "APPROVED",
      },
    });

    expect((await remove(doc.id)).status).toBe(200);
    const kept = await prisma.pendingRequirement.findUniqueOrThrow({ where: { id: decided.id } });
    expect(kept.documentId).toBeNull();
    expect(kept.status).toBe("APPROVED");
  });

  it("answers 404 to another company, and removes neither the file nor the record", async () => {
    const owner = await createCompanyUser("Owner Co", "test_category");
    const other = await createCompanyUser("Other Co", "test_category");
    const doc = await documentWithFile(owner.companyId!);
    logInAs(other);

    const res = await remove(doc.id);

    expect(res.status).toBe(404);
    expect(files.has(doc.fileUrl)).toBe(true);
    expect(await prisma.document.findUnique({ where: { id: doc.id } })).not.toBeNull();
  });

  it("answers 404 for a document that does not exist, so a second try after success is harmless", async () => {
    const user = await createCompanyUser("Twice Co", "test_category");
    logInAs(user);
    const doc = await documentWithFile(user.companyId!);

    expect((await remove(doc.id)).status).toBe(200);
    expect((await remove(doc.id)).status).toBe(404);
  });

  it("answers 401 without a login and 400 for a user without a company", async () => {
    logInAs(null);
    expect((await remove(1)).status).toBe(401);

    logInAs(await createUserWithoutCompany("no-company@example.test"));
    expect((await remove(1)).status).toBe(400);
  });

  it("answers 400 for an id that is not a number", async () => {
    logInAs(await createCompanyUser("Bad Id Co", "test_category"));
    expect((await remove("abc")).status).toBe(400);
  });

  it("keeps the record when the file cannot be deleted, so the user can try again", async () => {
    const user = await createCompanyUser("Storage Down Co", "test_category");
    logInAs(user);
    const doc = await documentWithFile(user.companyId!);
    vi.mocked(r2.send).mockRejectedValueOnce(new Error("storage unreachable"));

    const res = await remove(doc.id);

    expect(res.status).toBe(502);
    expect(await prisma.document.findUnique({ where: { id: doc.id } })).not.toBeNull();
    expect(files.has(doc.fileUrl)).toBe(true);
    // The retry works: nothing was left half done.
    expect((await remove(doc.id)).status).toBe(200);
    expect(files.has(doc.fileUrl)).toBe(false);
  });

  it("keeps the record and says so when the file is gone but the database step fails", async () => {
    const user = await createCompanyUser("Db Down Co", "test_category");
    logInAs(user);
    const doc = await documentWithFile(user.companyId!);
    vi.spyOn(prisma, "$transaction").mockRejectedValueOnce(new Error("database down"));

    const res = await remove(doc.id);

    expect(res.status).toBe(500);
    expect(files.has(doc.fileUrl)).toBe(false);
    expect(await prisma.document.findUnique({ where: { id: doc.id } })).not.toBeNull();
    // Deleting a missing file is not an error, so the retry finishes the job.
    expect((await remove(doc.id)).status).toBe(200);
    expect(await prisma.document.findUnique({ where: { id: doc.id } })).toBeNull();
  });

  it("refuses to delete a file outside the company's own folder", async () => {
    const user = await createCompanyUser("Wrong Key Co", "test_category");
    logInAs(user);
    const doc = await prisma.document.create({
      data: { companyId: user.companyId!, fileUrl: "company-999999/someone-elses.pdf" },
    });
    files.set(doc.fileUrl, "another company's file");

    const res = await remove(doc.id);

    expect(res.status).toBe(500);
    expect(files.has(doc.fileUrl)).toBe(true);
    expect(await prisma.document.findUnique({ where: { id: doc.id } })).not.toBeNull();
    expect(errorSpy).toHaveBeenCalled();
  });
});
