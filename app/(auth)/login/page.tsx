"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { authStyles as ui } from "@/components/auth/styles";
import { loginErrorMessage } from "@/utils/authMessages";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // NEW: no double submits

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", { email, password, redirect: false });

    if (result?.error) {
      setError(loginErrorMessage(result.error));
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className={ui.form}>
      <div>
        <h1 className={ui.heading}>Welcome back</h1>
        <p className={ui.lead}>See what&apos;s covered and what&apos;s about to expire.</p>
      </div>

      {/* role="alert": screen readers announce it the moment it appears */}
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
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className={ui.field}
        />
      </label>

      <button type="submit" disabled={loading} className={ui.primary}>
        {loading ? "Logging in..." : "Log in"}
      </button>

      <p className={ui.footer}>
        New here?{" "}
        <Link href="/register" className={ui.link}>
          Create an account
        </Link>
      </p>
    </form>
  );
}
