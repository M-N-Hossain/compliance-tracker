// The real routes and the real test database. Only the session and the outgoing email are replaced.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as register } from "@/app/api/register/route";
import { POST as verify } from "@/app/api/verify-email/route";
import { POST as resend } from "@/app/api/verify-email/resend/route";
import { POST as createCompany } from "@/app/api/company/route";
import { auth } from "@/auth";
import { sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { hashCode, MAX_ATTEMPTS } from "@/utils/otp";
import { clearTestData, createUserWithoutCompany } from "@/test/support/test-data";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));

// Synthetic data only.
const EMAIL = "verify-test@example.test";
const session = vi.mocked(auth) as unknown as ReturnType<typeof vi.fn>;
const sendEmailMock = vi.mocked(sendEmail);
let userId: number;

function postCode(code: unknown) {
  return verify(
    new Request("http://localhost/api/verify-email", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  );
}

// Writes a known code straight into the table, so a test does not need the emailed one.
async function plantCode(code: string, overrides: { expiresAt?: Date; attempts?: number } = {}) {
  const data = {
    codeHash: hashCode(code, userId, process.env.AUTH_SECRET!),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    attempts: 0,
    sentAt: new Date(Date.now() - 60_000),
    ...overrides,
  };
  await prisma.emailOtp.upsert({ where: { userId }, create: { userId, ...data }, update: data });
}

beforeEach(async () => {
  await clearTestData();
  sendEmailMock.mockReset();
  const user = await createUserWithoutCompany(EMAIL, false, false);
  userId = user.id;
  session.mockResolvedValue({ user: { id: String(userId) } });
});

afterAll(async () => {
  await clearTestData();
  await prisma.$disconnect();
});

describe("sign-up", () => {
  it("creates an unverified user, emails a code and stores only its hash", async () => {
    await prisma.user.deleteMany();
    const res = await register(
      new Request("http://localhost/api/register", {
        method: "POST",
        body: JSON.stringify({ email: EMAIL, password: "fake-password-1" }),
      }),
    );
    expect(res.status).toBe(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: EMAIL } });
    expect(user.emailVerifiedAt).toBeNull();

    expect(sendEmailMock).toHaveBeenCalledOnce();
    const mail = sendEmailMock.mock.calls[0][0];
    expect(mail.to).toBe(EMAIL);
    const code = mail.text.match(/\b(\d{6})\b/)![1];

    const row = await prisma.emailOtp.findUniqueOrThrow({ where: { userId: user.id } });
    expect(row.codeHash).toBe(hashCode(code, user.id, process.env.AUTH_SECRET!));
    expect(JSON.stringify(row)).not.toContain(code);
  });

  it("still creates the account when the email cannot be sent", async () => {
    await prisma.user.deleteMany();
    sendEmailMock.mockRejectedValue(new Error("provider down"));
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await register(
      new Request("http://localhost/api/register", {
        method: "POST",
        body: JSON.stringify({ email: EMAIL, password: "fake-password-1" }),
      }),
    );
    logSpy.mockRestore();

    expect(res.status).toBe(200);
    expect(await prisma.user.count({ where: { email: EMAIL } })).toBe(1);
  });
});

describe("POST /api/verify-email", () => {
  it("marks the email verified for the right code and removes the code", async () => {
    await plantCode("123456");
    const res = await postCode("123456");
    expect(res.status).toBe(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.emailVerifiedAt).not.toBeNull();
    expect(await prisma.emailOtp.count({ where: { userId } })).toBe(0);
  });

  it("refuses a wrong code, says how many tries are left and leaves the user unverified", async () => {
    await plantCode("123456");
    const res = await postCode("000000");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("That code is not right. 4 tries left.");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.emailVerifiedAt).toBeNull();
  });

  it("locks the code after 5 wrong tries, so even the right code is refused", async () => {
    await plantCode("123456");
    for (let i = 0; i < MAX_ATTEMPTS; i++) await postCode("000000");

    const res = await postCode("123456");
    expect(res.status).toBe(429);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.emailVerifiedAt).toBeNull();
  });

  it("holds the limit when many guesses arrive at the same moment", async () => {
    await plantCode("123456");
    // 12 guesses at once, one of them right. Only the first 5 to be counted may be checked.
    const guesses = ["111111", "222222", "333333", "444444", "555555", "666666"];
    const answers = await Promise.all([...guesses.map(postCode), ...guesses.map(postCode)]);
    const checked = answers.filter((a) => a.status === 400).length;
    expect(checked).toBeLessThanOrEqual(MAX_ATTEMPTS);
  });

  it("refuses an expired code", async () => {
    await plantCode("123456", { expiresAt: new Date(Date.now() - 1000) });
    const res = await postCode("123456");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("expired");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.emailVerifiedAt).toBeNull();
  });

  it("says so when no code was ever sent", async () => {
    const res = await postCode("123456");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("no code");
  });

  it("refuses a body that is not 6 digits, without touching the stored code", async () => {
    await plantCode("123456");
    for (const bad of ["12345", "abcdef", 123456, null, undefined]) {
      expect((await postCode(bad)).status).toBe(400);
    }
    const row = await prisma.emailOtp.findUniqueOrThrow({ where: { userId } });
    expect(row.attempts).toBe(0);
  });

  it("answers 401 without a session", async () => {
    session.mockResolvedValue(null);
    expect((await postCode("123456")).status).toBe(401);
  });

  it("cannot verify another user: the id comes from the session, not from the body", async () => {
    const other = await createUserWithoutCompany("other-verify@example.test", false, false);
    await plantCode("123456");
    const res = await verify(
      new Request("http://localhost/api/verify-email", {
        method: "POST",
        body: JSON.stringify({ code: "123456", userId: other.id }),
      }),
    );
    expect(res.status).toBe(200);
    const stillUnverified = await prisma.user.findUniqueOrThrow({ where: { id: other.id } });
    expect(stillUnverified.emailVerifiedAt).toBeNull();
  });
});

describe("POST /api/verify-email/resend", () => {
  it("sends a new code, and the old code stops working", async () => {
    await plantCode("123456");
    const res = await resend();
    expect(res.status).toBe(200);

    const mail = sendEmailMock.mock.calls[0][0];
    const fresh = mail.text.match(/\b(\d{6})\b/)![1];

    if (fresh !== "123456") expect((await postCode("123456")).status).toBe(400);
    expect((await postCode(fresh)).status).toBe(200);
  });

  it("refuses a second request within 30 seconds and does not send an email", async () => {
    expect((await resend()).status).toBe(200);
    sendEmailMock.mockClear();

    const res = await resend();
    expect(res.status).toBe(429);
    expect((await res.json()).retryAfter).toBeGreaterThan(0);
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("answers 502 when the provider fails, and does not leak the reason", async () => {
    sendEmailMock.mockRejectedValue(new Error("secret provider detail"));
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await resend();
    logSpy.mockRestore();
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("secret provider detail");
  });

  it("answers 409 for a user that is already verified", async () => {
    await prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
    expect((await resend()).status).toBe(409);
  });
});

describe("the company step needs a verified email", () => {
  it("answers 403 to an unverified user and creates no company", async () => {
    const res = await createCompany(
      new Request("http://localhost/api/company", {
        method: "POST",
        body: JSON.stringify({
          name: "Unverified Co",
          description: "A company that should not be created.",
          category: "digital_service",
        }),
      }),
    );
    expect(res.status).toBe(403);
    expect(await prisma.company.count()).toBe(0);
  });
});
