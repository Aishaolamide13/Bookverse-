"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not sign in.");
      router.push(data.next || "/admin/verify");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="adm-email">Email</label>
      <input id="adm-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
      <label htmlFor="adm-pass">Password</label>
      <input id="adm-pass" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <div className="adm-error" role="alert">{error}</div>}
      <button className="adm-btn adm-btn--gold" type="submit" disabled={busy}>{busy ? "Checking…" : "Continue"}</button>
    </form>
  );
}

export function AdminCodeForm({ mode }: { mode: "verify" | "setup" }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(mode === "setup" ? "/api/admin/setup" : "/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not check the code.");
      router.push(data.next || "/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check the code.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="adm-code">6-digit code</label>
      <input
        id="adm-code"
        className="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        required
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        autoFocus
        placeholder="000000"
      />
      {error && <div className="adm-error" role="alert">{error}</div>}
      <button className="adm-btn adm-btn--gold" type="submit" disabled={busy || code.length !== 6}>
        {busy ? "Checking…" : mode === "setup" ? "Turn on two-step and open admin" : "Open admin"}
      </button>
    </form>
  );
}
