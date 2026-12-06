// The real routes and the real test database. Only the session and the outgoing email are replaced.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as register } from "@/app/api/register/route";
import { POST as verify } from "@/app/api/verify-email/route";
import { POST as resend } from "@/app/api/verify-email/resend/route";
import { POST as createCompany } from "@/app/api/company/route";
import { auth } from "@/auth";
import { EmailProviderError, sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { hashCode, MAX_ATTEMPTS } from "@/utils/otp";
import { clearTestData, createUserWithoutCompany } from "@/test/support/test-data";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
// Only the sending is replaced. The error class stays real, because the route checks for it.
vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email")>()),
  sendEmail: vi.fn(),
}));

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
    // 12 wrong guesses at once. Only the first 5 to be counted may be checked, the rest are locked.
    const guesses = ["111111", "222222", "333333", "444444", "555555", "666666"];
    const answers = await Promise.all([...guesses.map(postCode), ...guesses.map(postCode)]);
    expect(answers.filter((a) => a.status === 400).length).toBeLessThanOrEqual(MAX_ATTEMPTS);
    expect(answers.filter((a) => a.status === 429).length).toBeGreaterThanOrEqual(
      12 - MAX_ATTEMPTS,
    );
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
    sendEmailMock.mockRejectedValue(new EmailProviderError(403, "secret provider detail"));
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await resend();
    logSpy.mockRestore();
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("secret provider detail");
  });

  it("answers 500, not 502, when the fault is not the email provider", async () => {
    sendEmailMock.mockRejectedValue(new Error("the database fell over"));
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await resend();
    logSpy.mockRestore();
    expect(res.status).toBe(500);
  });

  it("gives the sending slot back when the email fails, so the user can try again at once", async () => {
    sendEmailMock.mockRejectedValueOnce(new EmailProviderError(500));
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await resend()).status).toBe(502);
    logSpy.mockRestore();

    expect(await prisma.emailOtp.findUnique({ where: { userId } })).toBeNull();
    expect((await resend()).status).toBe(200);
  });

  it("keeps the old code and its wait when a resend fails", async () => {
    await plantCode("123456");
    const before = await prisma.emailOtp.findUniqueOrThrow({ where: { userId } });
    sendEmailMock.mockRejectedValueOnce(new EmailProviderError(500));
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await resend()).status).toBe(502);
    logSpy.mockRestore();

    // The wait is exactly what it was, so the failed send cost the user nothing.
    const after = await prisma.emailOtp.findUniqueOrThrow({ where: { userId } });
    expect(after.sentAt).toEqual(before.sentAt);
    expect(after.codeHash).toBe(before.codeHash);
    // And the old code still works.
    expect((await postCode("123456")).status).toBe(200);
  });

  it("still reports the email fault when giving the slot back fails too", async () => {
    await plantCode("123456");
    sendEmailMock.mockRejectedValueOnce(new EmailProviderError(500));
    vi.spyOn(prisma.emailOtp, "updateMany")
      .mockResolvedValueOnce({ count: 1 }) // the claim works
      .mockRejectedValueOnce(new Error("database down")); // the give-back does not
    const logSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await resend();
    logSpy.mockRestore();

    expect(res.status).toBe(502);
  });

  it("sends one email when two first-time resends arrive at the same moment", async () => {
    // No row exists yet, so the race is on creating it, not on claiming it.
    const answers = await Promise.all([resend(), resend()]);
    expect(answers.map((a) => a.status).sort()).toEqual([200, 429]);
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
  });

  it("sends one email when two resends arrive at the same moment", async () => {
    await plantCode("123456");
    const answers = await Promise.all([resend(), resend()]);
    expect(answers.map((a) => a.status).sort()).toEqual([200, 429]);
    expect(sendEmailMock).toHaveBeenCalledTimes(1);
  });

  it("does not hand out fresh tries: wrong tries carry over to the new code", async () => {
    await plantCode("123456", { attempts: 3 });
    expect((await resend()).status).toBe(200);
    const row = await prisma.emailOtp.findUniqueOrThrow({ where: { userId } });
    expect(row.attempts).toBe(3);
  });

  // The email takes a moment to send. A guess made in that moment must still be counted.
  it("keeps a wrong guess made while the email is being sent", async () => {
    await plantCode("123456");
    sendEmailMock.mockImplementationOnce(async () => {
      expect((await postCode("000000")).status).toBe(400);
    });

    expect((await resend()).status).toBe(200);

    const row = await prisma.emailOtp.findUniqueOrThrow({ where: { userId } });
    expect(row.attempts).toBe(1);
  });

  // The user can type the old code from the first email while the new one is being sent.
  it("answers 200, not 500, when the user is verified while the email is being sent", async () => {
    await plantCode("123456");
    sendEmailMock.mockImplementationOnce(async () => {
      expect((await postCode("123456")).status).toBe(200);
    });

    expect((await resend()).status).toBe(200);

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.emailVerifiedAt).not.toBeNull();
    expect(await prisma.emailOtp.findUnique({ where: { userId } })).toBeNull();
  });

  it("refuses a new code while the user is locked out, and says how long to wait", async () => {
    await plantCode("123456", { attempts: MAX_ATTEMPTS });
    const res = await resend();
    expect(res.status).toBe(429);
    expect((await res.json()).retryAfter).toBeGreaterThan(60);
    expect(sendEmailMock).not.toHaveBeenCalled();
  });

  it("lets the user ask again once the locked code has expired, with fresh tries", async () => {
    await plantCode("123456", {
      attempts: MAX_ATTEMPTS,
      expiresAt: new Date(Date.now() - 1000),
    });
    expect((await resend()).status).toBe(200);
    const row = await prisma.emailOtp.findUniqueOrThrow({ where: { userId } });
    expect(row.attempts).toBe(0);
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
