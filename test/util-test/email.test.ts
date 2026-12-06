import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmailProviderError, sendEmail } from "@/lib/email";

// Synthetic data only. fetch is replaced, so nothing leaves the machine.
const MAIL = { to: "email-test@example.test", subject: "Subject", text: "Body" };

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "fake-resend-api-key");
  vi.stubEnv("EMAIL_FROM", "Fake <fake@example.test>");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendEmail", () => {
  it("names the status and Resend's error type when the provider refuses, and keeps the address out", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            name: "validation_error",
            message: "You can only send to email-test@example.test",
          }),
          { status: 403 },
        ),
      ),
    );

    const error = await sendEmail(MAIL).catch((e) => e);

    expect(error).toBeInstanceOf(EmailProviderError);
    expect(error.name).toBe("EmailProviderError");
    expect(error.code).toBe("403 validation_error");
    expect(`${error.message} ${error.code}`).not.toContain("email-test@example.test");
  });

  it("still gives the status when the answer is not JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("oops", { status: 502 })));
    const error = await sendEmail(MAIL).catch((e) => e);
    expect(error.code).toBe("502");
  });

  it("reports a network failure as an email fault, without the address", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("fetch failed for email-test@example.test")),
    );
    const error = await sendEmail(MAIL).catch((e) => e);
    expect(error).toBeInstanceOf(EmailProviderError);
    expect(error.code).toBe("network_error");
    expect(`${error.message} ${error.code}`).not.toContain("email-test@example.test");
  });

  it("reports a timeout as an email fault", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new DOMException("The operation timed out", "TimeoutError")),
    );
    const error = await sendEmail(MAIL).catch((e) => e);
    expect(error).toBeInstanceOf(EmailProviderError);
    expect(error.code).toBe("timeout");
  });

  it("fails as an email fault in production when no key is set up", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    const error = await sendEmail(MAIL).catch((e) => e);
    expect(error).toBeInstanceOf(EmailProviderError);
    expect(error.code).toBe("not_configured");
  });

  it("sends the sender, recipient and key the provider needs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendEmail(MAIL);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer fake-resend-api-key");
    expect(JSON.parse(init.body)).toMatchObject({
      from: "Fake <fake@example.test>",
      to: [MAIL.to],
    });
  });
});
