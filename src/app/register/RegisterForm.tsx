"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ROLES } from "@/lib/roles";
import { ROLE_INFO } from "@/lib/constants";

export function RegisterForm({ initialRole }: { initialRole?: string }) {
  const router = useRouter();
  const start = initialRole && (ROLES as readonly string[]).includes(initialRole) ? [initialRole] : ["reader"];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<string[]>(start);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function toggle(role: string) {
    setRoles((current) => (current.includes(role) ? current.filter((r) => r !== role) : [...current, role]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!roles.length) {
      setError("Choose at least one role.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, roles, role: roles[0] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create your account.");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your account.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 13 }}>
      <div className="field">
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Amaka Obi" autoComplete="name" />
      </div>
      <div className="field">
        <label className="label" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
      </div>
      <div className="field">
        <label className="label" htmlFor="password">Password</label>
        <input id="password" className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" />
      </div>
      <div className="field">
        <span className="label">Your roles</span>
        <div className="row wrap" style={{ gap: 7 }}>
          {ROLES.map((role) => {
            const active = roles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggle(role)}
                className="tag"
                aria-pressed={active}
                style={{
                  cursor: "pointer",
                  background: active ? "#3b2a1e" : "#f1e5d3",
                  color: active ? "#fbf4e7" : "#6b4f37",
                  borderColor: active ? "#3b2a1e" : "#e6d6bf",
                }}
              >
                {ROLE_INFO[role]?.emoji} {ROLE_INFO[role]?.label ?? role}
              </button>
            );
          })}
        </div>
        <span className="hint">The first role you pick shapes your dashboard. Add or change roles in your profile.</span>
      </div>
      {error && <div className="error-text" role="alert">{error}</div>}
      <button className="btn btn-block btn-lg" type="submit" disabled={busy}>
        {busy ? "Creating your account…" : "Create my BookVerse account"}
      </button>
      <p className="tiny muted">
        By joining you agree to keep BookVerse a kind place for readers and writers. Test-mode wallet balances are not real money.
      </p>
    </form>
  );
}
