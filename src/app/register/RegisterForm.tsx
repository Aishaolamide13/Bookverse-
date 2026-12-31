"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ROLES } from "@/lib/roles";
import { ROLE_INFO } from "@/lib/constants";
import { PasswordField } from "@/components/PasswordField";
import { GoogleButton } from "@/components/GoogleButton";
import { Icon } from "@/components/Icon";

export function RegisterForm({ initialRole, googleConfigured = false }: { initialRole?: string; googleConfigured?: boolean }) {
  const router = useRouter();
  const start = initialRole && (ROLES as readonly string[]).includes(initialRole) ? [initialRole] : ["reader"];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roles, setRoles] = useState<string[]>(start);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifyLink, setVerifyLink] = useState("");
  const [sentByEmail, setSentByEmail] = useState(false);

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
    if (!agreed) {
      setError("Please accept the Terms and Privacy Policy to continue.");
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
      if (data.verifyLink) {
        setVerifyLink(data.verifyLink);
        setSentByEmail(false);
        setBusy(false);
        return;
      }
      if (data.verificationSent) {
        setSentByEmail(true);
        setVerifyLink("sent");
        setBusy(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your account.");
      setBusy(false);
    }
  }

  if (verifyLink) {
    return (
      <div className="stack" style={{ gap: 14 }}>
        <div className="notice notice-good">
          <Icon name="mail" size={17} style={{ flex: "none", marginTop: 1 }} />
          <div>
            <b>One last step: confirm your email.</b>
            <p className="small" style={{ marginTop: 4 }}>
              {sentByEmail
                ? `We sent a confirmation link to ${email}. Open it to finish setting up your account.`
                : "Email delivery is not connected yet, so your confirmation link is shown here. Open it to confirm your address."}
            </p>
          </div>
        </div>
        {verifyLink !== "sent" && (
          <Link href={verifyLink} className="btn btn-block">
            Confirm my email
          </Link>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={() => {
            router.push("/dashboard");
            router.refresh();
          }}
        >
          Go to my dashboard
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 13 }}>
      <GoogleButton configured={googleConfigured} />
      <div className="field">
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Amaka Obi" autoComplete="name" />
      </div>
      <div className="field">
        <label className="label" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
      </div>
      <PasswordField
        id="password"
        value={password}
        onChange={setPassword}
        minLength={8}
        autoComplete="new-password"
        placeholder="At least 8 characters"
        hint="Use 8 or more characters."
      />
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
                  background: active ? "var(--espresso)" : "var(--paper-2)",
                  color: active ? "#fbf4e7" : "var(--ink-soft)",
                  borderColor: active ? "var(--espresso)" : "var(--line-strong)",
                }}
              >
                {ROLE_INFO[role]?.emoji} {ROLE_INFO[role]?.label ?? role}
              </button>
            );
          })}
        </div>
        <span className="hint">The first role you pick shapes your dashboard. Add or change roles in your profile.</span>
      </div>
      <label className="row" style={{ gap: 10, alignItems: "flex-start", fontSize: 13.5 }}>
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ marginTop: 3, width: 18, height: 18, flex: "none" }} />
        <span>
          I agree to the <Link href="/terms" style={{ textDecoration: "underline" }}>Terms of Use</Link> and the{" "}
          <Link href="/privacy" style={{ textDecoration: "underline" }}>Privacy Policy</Link>.
        </span>
      </label>
      {error && <div className="error-text" role="alert">{error}</div>}
      <button className="btn btn-block btn-lg" type="submit" disabled={busy}>
        {busy ? "Creating your account…" : "Create my BookVerse account"}
      </button>
      <p className="tiny muted">
        We will send you a link to confirm your email. You need a confirmed email before you can publish a book.
      </p>
    </form>
  );
}
