// What the logs show when the provider refuses: the status and Resend's error type, such as
// "403 validation_error". The route handlers log only an error's name and code, so both go there.
export class EmailProviderError extends Error {
  code: string;
  constructor(status: number, kind?: string) {
    super(`The email provider answered ${status}`);
    this.name = "EmailProviderError";
    this.code = kind ? `${status} ${kind}` : String(status);
  }
}

// Sends one plain-text email through Resend's HTTP API. It is a plain fetch on purpose:
// one call does not justify a new package.
export async function sendEmail(mail: { to: string; subject: string; text: string }) {
  const key = process.env.RESEND_API_KEY;

  if (!key) {
    // Without a key, a developer can still sign up: the email is printed here instead.
    // In production this must fail loudly, or users would wait for an email that never comes.
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not set up: RESEND_API_KEY is missing");
    }
    // The address is left out of the log on purpose.
    console.info(`[dev email, not sent] ${mail.subject}\n${mail.text}`);
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    // Without a limit, a provider that never answers would hang sign-up for ever.
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Compliance Tracker <onboarding@resend.dev>",
      to: [mail.to],
      subject: mail.subject,
      text: mail.text,
    }),
  });

  if (!response.ok) {
    // Only the error type is kept: the message text could repeat the address.
    const body = await response.json().catch(() => null);
    throw new EmailProviderError(
      response.status,
      typeof body?.name === "string" ? body.name : undefined,
    );
  }
}
