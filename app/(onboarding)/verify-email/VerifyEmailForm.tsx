"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SignupSteps from "@/components/auth/signupSteps";
import { authStyles as ui } from "@/components/auth/styles";
import { SERVER_ERROR_MESSAGE } from "@/utils/authMessages";
import { OTP_LENGTH, RESEND_COOLDOWN_SECONDS } from "@/utils/otp";

const NETWORK_MESSAGE = "Could not reach the server. Please try again.";

export function VerifyEmailForm({ email, initialWait }: { email: string; initialWait: number }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(initialWait);

  // One tick per second while the "send again" button is locked.
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const res = await fetch("/api/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        // A server that fell over may send no body, and then res.json() throws.
        const data = await res.json().catch(() => null);
        setError(data?.error ?? SERVER_ERROR_MESSAGE);
        setCode("");
        return;
      }
      router.push("/company/setup");
    } catch {
      setError(NETWORK_MESSAGE);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/verify-email/resend", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (typeof data?.retryAfter === "number") setWait(data.retryAfter);
        setError(data?.error ?? SERVER_ERROR_MESSAGE);
        return;
      }
      setCode("");
      setWait(RESEND_COOLDOWN_SECONDS);
      setNotice("A new code is on its way. The old one no longer works.");
    } catch {
      setError(NETWORK_MESSAGE);
    }
  }

  const digits = code.split("");
  const activeBox = Math.min(digits.length, OTP_LENGTH - 1);

  return (
    <form onSubmit={handleSubmit} className={ui.form}>
      <SignupSteps current={2} />
      <div>
        <p className={ui.eyebrow}>Step 2 of 3</p>
        <h1 className={ui.heading}>Check your email</h1>
        <p className={ui.lead}>
          We sent a {OTP_LENGTH} digit code to <strong className="text-ink">{email}</strong>. It
          works for 10 minutes.
        </p>
      </div>

      {error && (
        <p role="alert" className={ui.error}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="bg-ok-soft text-ok rounded-md px-3 py-2.5 text-sm">
          {notice}
        </p>
      )}

      {/* One real input sits over six drawn boxes. The boxes are only a picture of what was
          typed, so a screen reader, a paste and the phone's code suggestion all still work. */}
      <div className="group relative self-start">
        <div className="flex gap-2.5" aria-hidden="true">
          {Array.from({ length: OTP_LENGTH }, (_, i) => (
            <div
              key={i}
              className={`bg-canvas flex h-15 w-12 items-center justify-center rounded-t-md border-b-2 font-mono text-2xl ${
                i === activeBox ? "group-focus-within:border-brand border-field" : "border-field"
              } ${i === activeBox ? "group-focus-within:border-b-4" : ""}`}
            >
              {digits[i] ?? ""}
            </div>
          ))}
        </div>
        <input
          aria-label={`${OTP_LENGTH} digit code`}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={OTP_LENGTH}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
          required
          className="absolute inset-0 h-full w-full opacity-0"
        />
      </div>

      <button type="submit" disabled={loading || code.length < OTP_LENGTH} className={ui.primary}>
        {loading ? "Checking..." : "Verify email"}
      </button>

      <p className={ui.hint}>
        No email yet? Check your spam folder, or{" "}
        <button
          type="button"
          onClick={handleResend}
          disabled={wait > 0}
          className={`${ui.link} disabled:text-muted disabled:no-underline`}
        >
          {wait > 0 ? `send a new code in ${wait}s` : "send a new code"}
        </button>
        .
      </p>
    </form>
  );
}
