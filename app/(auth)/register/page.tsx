"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import SignupSteps from "@/components/auth/signupSteps";
import { authStyles as ui } from "@/components/auth/styles";
import { SERVER_ERROR_MESSAGE } from "@/utils/authMessages";

const ACCOUNT_CREATED_MESSAGE =
  "Your account was created, but we could not log you in. Please log in.";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      // A server that fell over may send no body, and then res.json() throws.
      const data = await res.json().catch(() => null);
      setError(data?.error ?? SERVER_ERROR_MESSAGE);
      setLoading(false);
      return;
    }

    // sign in with the same credentials, so the user goes straight to step 2 (the email code).
    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) {
      setError(ACCOUNT_CREATED_MESSAGE);
      setLoading(false);
      return;
    }

    router.push("/verify-email");
  }

  return (
    <form onSubmit={handleSubmit} className={ui.form}>
      <SignupSteps current={1} />
      <div>
        <p className={ui.eyebrow}>Step 1 of 3</p>
        <h1 className={ui.heading}>Create an account</h1>
        <p className={ui.lead}>
          Next we check your email, then you tell us about your company and we build your checklist.
        </p>
      </div>

      {error && (
        <p role="alert" className={ui.error}>
          {error}
        </p>
      )}

      <label className={ui.label}>
        Email
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className={ui.field}
        />
      </label>

      <label className={ui.label}>
        Password
        <input
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className={ui.field}
        />
        <span className={ui.hint}>At least 8 characters</span>
      </label>

      <button type="submit" disabled={loading} className={ui.primary}>
        {loading ? "Creating account..." : "Create account"}
      </button>

      <p className={ui.footer}>
        Already have an account?{" "}
        <Link href="/login" className={ui.link}>
          Log in
        </Link>
      </p>
    </form>
  );
}
