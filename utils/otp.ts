import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 30;

export function generateCode(): string {
  // randomInt is cryptographically secure. Math.random is not, and a code can be guessed.
  return String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0");
}

export function isValidCodeFormat(code: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code);
}

// A keyed hash, not a plain one: there are only a million codes, so a plain hash of one
// could be reversed in a blink by anyone who reads the database. Without the secret they cannot.
// The user id is in it so that the same code for two users gives two different hashes.
export function hashCode(code: string, userId: number, secret: string): string {
  return createHmac("sha256", secret).update(`${userId}:${code}`).digest("hex");
}

export type StoredOtp = { codeHash: string; expiresAt: Date; attempts: number };
export type OtpVerdict = "ok" | "wrong" | "expired" | "locked";

// attempts already includes the try being judged: the caller counts a try before it looks.
// Counting first is what makes the limit hold when many guesses arrive at the same moment.
export function judgeCode(input: {
  stored: StoredOtp;
  code: string;
  userId: number;
  secret: string;
  now: Date;
}): OtpVerdict {
  const { stored, code, userId, secret, now } = input;

  if (stored.attempts > MAX_ATTEMPTS) return "locked";
  if (now.getTime() > stored.expiresAt.getTime()) return "expired";

  const given = Buffer.from(hashCode(code, userId, secret), "hex");
  const expected = Buffer.from(stored.codeHash, "hex");
  // timingSafeEqual throws on different lengths, so a malformed stored hash is just "wrong".
  const same = given.length === expected.length && timingSafeEqual(given, expected);
  return same ? "ok" : "wrong";
}

// Seconds the user still has to wait before a new code may be sent. 0 means go ahead.
export function resendWaitSeconds(sentAt: Date, now: Date): number {
  const elapsed = (now.getTime() - sentAt.getTime()) / 1000;
  return Math.max(0, Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed));
}

export function otpEmailText(code: string): string {
  return [
    `Your Compliance Tracker code is ${code}.`,
    "",
    `It works for ${OTP_TTL_MS / 60000} minutes. If you did not sign up, you can ignore this email.`,
  ].join("\n");
}

export const OTP_MESSAGES = {
  format: `Enter the ${OTP_LENGTH} digit code from the email.`,
  expired: "That code has expired. Send a new one.",
  locked: "Too many wrong codes. Please wait a few minutes, then send a new one.",
  missing: "There is no code waiting. Send a new one.",
  sendFailed: "We could not send the email. Please try again in a moment.",
};

export function wrongCodeMessage(triesLeft: number): string {
  if (triesLeft <= 0) return OTP_MESSAGES.locked;
  return `That code is not right. ${triesLeft} ${triesLeft === 1 ? "try" : "tries"} left.`;
}

export function waitMessage(seconds: number): string {
  // A lock can last minutes, and "540 seconds" is hard to picture.
  if (seconds >= 120) {
    return `Please wait ${Math.ceil(seconds / 60)} minutes before asking for another code.`;
  }
  return `Please wait ${seconds} seconds before asking for another code.`;
}
