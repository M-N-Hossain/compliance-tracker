import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import {
  generateCode,
  hashCode,
  judgeCode,
  MAX_ATTEMPTS,
  otpEmailText,
  OTP_TTL_MS,
  RESEND_COOLDOWN_SECONDS,
  resendWaitSeconds,
} from "@/utils/otp";

function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return secret;
}

// Makes a new code, replaces any old one and emails it.
// Returns how long to wait when a code was sent a moment ago, or while the user is locked out.
export async function issueOtp(
  userId: number,
  email: string,
  now: Date = new Date(),
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const existing = await prisma.emailOtp.findUnique({ where: { userId } });
  const alive = existing !== null && now.getTime() < existing.expiresAt.getTime();

  if (existing) {
    const wait = resendWaitSeconds(existing.sentAt, now);
    if (wait > 0) return { ok: false, retryAfter: wait };

    // Out of tries on a code that is still valid: a new code now would give five more guesses
    // every 30 seconds. The lock holds until that code would have expired.
    if (alive && existing.attempts >= MAX_ATTEMPTS) {
      return {
        ok: false,
        retryAfter: Math.ceil((existing.expiresAt.getTime() - now.getTime()) / 1000),
      };
    }
  }

  const code = generateCode();
  const data = {
    codeHash: hashCode(code, userId, authSecret()),
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    // Wrong tries carry over to the new code while the old one is alive (the final write leaves
    // them alone then). Resetting them would let someone keep guessing by asking for new codes.
    attempts: 0,
    sentAt: now,
  };

  // Take the sending slot BEFORE the email goes out, in one step that only one request can win.
  // Two resends at the same moment would otherwise both pass the 30 second check.
  if (existing) {
    const claimed = await prisma.emailOtp.updateMany({
      where: { userId, sentAt: existing.sentAt },
      data: { sentAt: now },
    });
    if (claimed.count === 0) return { ok: false, retryAfter: RESEND_COOLDOWN_SECONDS };
  } else {
    try {
      await prisma.emailOtp.create({ data: { userId, ...data } });
    } catch (error) {
      // P2002: a parallel request created the row first.
      if ((error as { code?: string }).code === "P2002") {
        return { ok: false, retryAfter: RESEND_COOLDOWN_SECONDS };
      }
      throw error;
    }
  }

  try {
    await sendEmail({
      to: email,
      subject: `Your Compliance Tracker code: ${code}`,
      text: otpEmailText(code),
    });
  } catch (error) {
    // The email never left, so give the slot back: the user must not wait 30 seconds for nothing.
    // If giving it back fails too, say so, but still report the email error: it is the cause.
    try {
      if (existing) {
        await prisma.emailOtp.updateMany({
          where: { userId, sentAt: now },
          data: { sentAt: existing.sentAt },
        });
      } else {
        await prisma.emailOtp.deleteMany({ where: { userId, sentAt: now } });
      }
    } catch (giveBackError) {
      console.error("Giving the resend slot back failed:", (giveBackError as Error)?.name);
    }
    throw error;
  }

  // Only now does the new code replace the old one, because only now is it on its way.
  if (existing) {
    // updateMany, not update: the user may have typed the old code while the email was sent. That
    // deletes the row, and then there is nothing to replace, which is fine and not an error.
    await prisma.emailOtp.updateMany({
      where: { userId },
      // While the old code is alive the tries are left out of this write. Guesses made while the
      // email was on its way are already counted, and writing back the count read before the send
      // would erase them.
      data: alive
        ? { codeHash: data.codeHash, expiresAt: data.expiresAt, sentAt: data.sentAt }
        : data,
    });
  }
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
