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
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Compliance Tracker <onboarding@resend.dev>",
      to: [mail.to],
      subject: mail.subject,
      text: mail.text,
    }),
  });

  // Only the status goes into the error: the answer body could repeat the address.
  if (!response.ok) throw new Error(`The email provider answered ${response.status}`);
}
