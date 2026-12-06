import { describe, expect, it } from "vitest";
import {
  generateCode,
  hashCode,
  isValidCodeFormat,
  judgeCode,
  MAX_ATTEMPTS,
  OTP_TTL_MS,
  RESEND_COOLDOWN_SECONDS,
  resendWaitSeconds,
  wrongCodeMessage,
  waitMessage,
} from "@/utils/otp";

// Synthetic values only.
const SECRET = "fake-otp-test-secret";
const NOW = new Date("2026-12-06T12:00:00Z");

function stored(code: string, overrides: Partial<{ expiresAt: Date; attempts: number }> = {}) {
  return {
    codeHash: hashCode(code, 7, SECRET),
    expiresAt: new Date(NOW.getTime() + OTP_TTL_MS),
    attempts: 1,
    ...overrides,
  };
}

describe("generateCode", () => {
  it("always gives 6 digits, keeping leading zeros", () => {
    for (let i = 0; i < 500; i++) expect(generateCode()).toMatch(/^\d{6}$/);
  });
});

describe("isValidCodeFormat", () => {
  it.each(["123456", "000000"])("accepts %s", (code) => {
    expect(isValidCodeFormat(code)).toBe(true);
  });
  it.each(["12345", "1234567", "12345a", "", " 123456", "123 456"])("rejects %j", (code) => {
    expect(isValidCodeFormat(code)).toBe(false);
  });
});

describe("hashCode", () => {
  it("is not the code, and differs by user and by secret", () => {
    const hash = hashCode("123456", 7, SECRET);
    expect(hash).not.toContain("123456");
    expect(hash).not.toBe(hashCode("123456", 8, SECRET));
    expect(hash).not.toBe(hashCode("123456", 7, "another-fake-secret"));
    expect(hash).toBe(hashCode("123456", 7, SECRET));
  });
});

describe("judgeCode", () => {
  const judge = (code: string, s = stored("123456"), now = NOW) =>
    judgeCode({ stored: s, code, userId: 7, secret: SECRET, now });

  it("accepts the right code", () => {
    expect(judge("123456")).toBe("ok");
  });

  it("refuses a wrong code", () => {
    expect(judge("654321")).toBe("wrong");
  });

  it("refuses a right code after it expired, but not at the last moment", () => {
    const s = stored("123456");
    expect(judge("123456", s, new Date(s.expiresAt.getTime() + 1))).toBe("expired");
    expect(judge("123456", s, s.expiresAt)).toBe("ok");
  });

  it("locks the code after 5 tries, even for the right code", () => {
    expect(judge("123456", stored("123456", { attempts: MAX_ATTEMPTS }))).toBe("ok");
    expect(judge("123456", stored("123456", { attempts: MAX_ATTEMPTS + 1 }))).toBe("locked");
  });

  it("treats a damaged stored hash as a wrong code and does not throw", () => {
    expect(judge("123456", { ...stored("123456"), codeHash: "zz" })).toBe("wrong");
  });

  it("does not accept a code made for another user", () => {
    const other = { ...stored("123456"), codeHash: hashCode("123456", 8, SECRET) };
    expect(judge("123456", other)).toBe("wrong");
  });
});

describe("resendWaitSeconds", () => {
  it("counts down from the cooldown to zero", () => {
    expect(resendWaitSeconds(NOW, NOW)).toBe(RESEND_COOLDOWN_SECONDS);
    expect(resendWaitSeconds(new Date(NOW.getTime() - 10_000), NOW)).toBe(20);
    expect(resendWaitSeconds(new Date(NOW.getTime() - 30_000), NOW)).toBe(0);
    expect(resendWaitSeconds(new Date(NOW.getTime() - 90_000), NOW)).toBe(0);
  });
});

describe("wrongCodeMessage", () => {
  it("says how many tries are left, and asks for a new code at zero", () => {
    expect(wrongCodeMessage(4)).toBe("That code is not right. 4 tries left.");
    expect(wrongCodeMessage(1)).toBe("That code is not right. 1 try left.");
    expect(wrongCodeMessage(0)).toContain("send a new one");
    expect(waitMessage(45)).toContain("45 seconds");
    expect(waitMessage(540)).toContain("9 minutes");
  });
});
