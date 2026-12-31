"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PasswordField } from "@/components/PasswordField";
import { GoogleButton } from "@/components/GoogleButton";

const GOOGLE_ERRORS: Record<string, string> = {
  unconfigured: "Google sign-in is not switched on yet.",
  state: "Google sign-in could not be checked. Please try again.",
  token: "Google did not complete the sign-in. Please try again.",
  email: "Google did not share an email address.",
  unverified: "That Google email is not confirmed.",
  failed: "Google sign-in did not finish. Please try again.",
};

export function LoginForm({ googleConfigured = false, googleStatus, next }: { googleConfigured?: boolean; googleStatus?: string; next?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(googleStatus ? GOOGLE_ERRORS[googleStatus] ?? "" : "");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not sign you in.");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign you in.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
      <GoogleButton configured={googleConfigured} />
      <div className="field">
        <label className="label" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </div>
      <PasswordField id="password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Your password" />
      {error && <div className="error-text" role="alert">{error}</div>}
      <button className="btn btn-block btn-lg" type="submit" disabled={busy}>
        {busy ? "Signing you in…" : "Sign in"}
      </button>

      <p className="tiny muted" style={{ textAlign: "center" }}>
        By signing in you agree to our <Link href="/terms" style={{ textDecoration: "underline" }}>Terms</Link> and{" "}
        <Link href="/privacy" style={{ textDecoration: "underline" }}>Privacy Policy</Link>.
      </p>

      <div className="notice" style={{ marginTop: 4 }}>
        <div>
          <b>Demo accounts</b>
          <div className="tiny" style={{ marginTop: 4, lineHeight: 1.7 }}>
            Reader: <code>reader@bookverse.app</code> · Author: <code>author@bookverse.app</code> · Editor: <code>editor@bookverse.app</code>
            <br />
            Password for all demo accounts: <code>BookVerse2026!</code>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ marginTop: 9 }}
            onClick={() => {
              setEmail("author@bookverse.app");
              setPassword("BookVerse2026!");
            }}
          >
            Fill the author demo
          </button>
        </div>
      </div>
    </form>
  );
}
