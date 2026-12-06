import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { EmailProviderError } from "@/lib/email";
import { issueOtp } from "@/lib/otp";
import { OTP_MESSAGES, waitMessage } from "@/utils/otp";
import { SERVER_ERROR_MESSAGE } from "@/utils/authMessages";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }

  const userId = Number(session.user.id);

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
    if (user.emailVerifiedAt) {
      return NextResponse.json({ error: "Your email is already verified." }, { status: 409 });
    }

    // A person sends a code to their own address only: the address comes from the user row.
    const result = await issueOtp(userId, user.email);
    if (!result.ok) {
      return NextResponse.json(
        { error: waitMessage(result.retryAfter), retryAfter: result.retryAfter },
        { status: 429 },
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const { name, code } = (error ?? {}) as { name?: string; code?: string };
    console.error("Sending the verification email failed:", name, code);
    // The email provider failing is not the same as our own server failing, so say which.
    if (error instanceof EmailProviderError || (error as Error)?.name === "TimeoutError") {
      return NextResponse.json({ error: OTP_MESSAGES.sendFailed }, { status: 502 });
    }
    return NextResponse.json({ error: SERVER_ERROR_MESSAGE }, { status: 500 });
  }
}
