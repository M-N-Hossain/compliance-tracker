import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";
import { resendWaitSeconds } from "@/utils/otp";
import { VerifyEmailForm } from "./VerifyEmailForm";

export default async function VerifyEmailPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.emailVerifiedAt) redirect(user.companyId ? "/dashboard" : "/company/setup");

  // A refresh must not give back a fresh "send again" button while the cooldown still runs.
  const otp = await prisma.emailOtp.findUnique({ where: { userId: user.id } });
  const waitSeconds = otp ? resendWaitSeconds(otp.sentAt, new Date()) : 0;

  return <VerifyEmailForm email={user.email} initialWait={waitSeconds} />;
}
