import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import {
  generateCode,
  hashCode,
  judgeCode,
  MAX_ATTEMPTS,
  otpEmailText,
  OTP_TTL_MS,
  resendWaitSeconds,
} from "@/utils/otp";

function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return secret;
}

// Makes a new code, replaces any old one and emails it.
// Returns how long to wait when a code was sent a moment ago.
export async function issueOtp(
  userId: number,
  email: string,
  now: Date = new Date(),
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const existing = await prisma.emailOtp.findUnique({ where: { userId } });
  if (existing) {
    const wait = resendWaitSeconds(existing.sentAt, now);
    if (wait > 0) return { ok: false, retryAfter: wait };
  }

  const code = generateCode();
  const data = {
    codeHash: hashCode(code, userId, authSecret()),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    attempts: 0,
    sentAt: now,
  };
  await prisma.emailOtp.upsert({ where: { userId }, create: { userId, ...data }, update: data });

  await sendEmail({
    to: email,
    subject: `Your Compliance Tracker code: ${code}`,
    text: otpEmailText(code),
  });
  return { ok: true };
}

export type VerifyOutcome =
  | { result: "ok" }
  | { result: "wrong"; triesLeft: number }
  | { result: "expired" | "locked" | "missing" };

export async function verifyOtp(
  userId: number,
  code: string,
  now: Date = new Date(),
): Promise<VerifyOutcome> {
  // The try is counted BEFORE the code is checked, in one atomic update. If it were counted
  // afterwards, a burst of guesses sent at once would all see "0 tries so far" and all be checked.
  let stored;
  try {
    stored = await prisma.emailOtp.update({
      where: { userId },
      data: { attempts: { increment: 1 } },
    });
  } catch (error) {
    // P2025: there is no row to update, so no code was ever sent, or it was already used.
    if ((error as { code?: string }).code === "P2025") return { result: "missing" };
    throw error;
  }

  const verdict = judgeCode({ stored, code, userId, secret: authSecret(), now });

  if (verdict === "ok") {
    // deleteMany does not throw if a parallel request already used the code.
    await prisma.$transaction([
      prisma.emailOtp.deleteMany({ where: { userId } }),
      prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: now } }),
    ]);
    return { result: "ok" };
  }
  if (verdict === "wrong") {
    return { result: "wrong", triesLeft: Math.max(0, MAX_ATTEMPTS - stored.attempts) };
  }
  return { result: verdict };
}

// True only for a user that exists and has proven the address.
export async function isEmailVerified(userId: number): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { emailVerifiedAt: true },
  });
  return user?.emailVerifiedAt != null;
}
