"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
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
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign you in.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
      <div className="field">
        <label className="label" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">Password</label>
        <input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />
      </div>
      {error && <div className="error-text" role="alert">{error}</div>}
      <button className="btn btn-block btn-lg" type="submit" disabled={busy}>
        {busy ? "Signing you in…" : "Sign in"}
      </button>

      <div className="notice" style={{ marginTop: 4 }}>
        <div>
          <b>Beta demo accounts</b>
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
