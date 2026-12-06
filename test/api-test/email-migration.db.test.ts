// The email check migration must not lock out people who signed up before it existed.
// It runs the migration's own UPDATE statement against the test database.
import { readFileSync } from "node:fs";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { clearTestData, createUserWithoutCompany } from "@/test/support/test-data";

// test-data imports the login helper, which needs this replacement to load.
vi.mock("@/lib/currentUser", () => ({ getCurrentUser: vi.fn() }));

const SQL = readFileSync("prisma/migrations/20261206170000_email_otp/migration.sql", "utf8");

beforeEach(clearTestData);

afterAll(async () => {
  await clearTestData();
  await prisma.$disconnect();
});

describe("the email_otp migration", () => {
  it("marks users who already exist as verified", async () => {
    const statement = SQL.match(/UPDATE "User" SET "emailVerifiedAt" = [^;]+;/)?.[0];
    expect(statement, "the migration has no UPDATE for existing users").toBeDefined();

    const old = await createUserWithoutCompany("signed-up-before@example.test", false, false);
    expect(old.emailVerifiedAt).toBeNull();

    await prisma.$executeRawUnsafe(statement!);

    const after = await prisma.user.findUniqueOrThrow({ where: { id: old.id } });
    expect(after.emailVerifiedAt).not.toBeNull();
  });

  it("adds the column before it fills it", () => {
    expect(SQL.indexOf("ADD COLUMN")).toBeGreaterThan(-1);
    expect(SQL.indexOf("ADD COLUMN")).toBeLessThan(SQL.indexOf("UPDATE"));
  });
});
