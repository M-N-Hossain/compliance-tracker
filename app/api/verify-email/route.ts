import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { verifyOtp } from "@/lib/otp";
import { SERVER_ERROR_MESSAGE } from "@/utils/authMessages";
import { isValidCodeFormat, OTP_MESSAGES, wrongCodeMessage } from "@/utils/otp";

export async function POST(request: Request) {
  // The user comes from the session and never from the body, so nobody can verify someone else.
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const code = body?.code;
  if (typeof code !== "string" || !isValidCodeFormat(code)) {
    return NextResponse.json({ error: OTP_MESSAGES.format }, { status: 400 });
  }

  const userId = Number(session.user.id);

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return NextResponse.json({ error: "Not logged in." }, { status: 401 });
    if (user.emailVerifiedAt) return NextResponse.json({ ok: true });

    const outcome = await verifyOtp(userId, code);

    switch (outcome.result) {
      case "ok":
        return NextResponse.json({ ok: true });
      case "wrong":
        return NextResponse.json({ error: wrongCodeMessage(outcome.triesLeft) }, { status: 400 });
      case "locked":
        return NextResponse.json({ error: OTP_MESSAGES.locked }, { status: 429 });
      case "expired":
        return NextResponse.json({ error: OTP_MESSAGES.expired }, { status: 400 });
      case "missing":
        return NextResponse.json({ error: OTP_MESSAGES.missing }, { status: 400 });
    }
  } catch (error) {
    // Log only name and code: a Prisma error message can quote the query, and so the email.
    const { name, code: errorCode } = (error ?? {}) as { name?: string; code?: string };
    console.error("Email check failed because of a server error:", name, errorCode);
    return NextResponse.json({ error: SERVER_ERROR_MESSAGE }, { status: 500 });
  }
}
