"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "./Icon";

export function VerifyEmailBanner({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function send() {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    setLink("");
    try {
      const res = await fetch("/api/auth/verify/send", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send the link.");
      if (data.alreadyVerified) {
        setDone(true);
        return;
      }
      setMessage(data.message || `We sent a link to ${email}.`);
      if (data.link) setLink(data.link);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the link.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="notice notice-good" style={{ marginBottom: 16 }}>
        <Icon name="check" size={16} style={{ flex: "none", marginTop: 2 }} />
        <div><b>Email confirmed.</b> You can publish books now.</div>
      </div>
    );
  }

  return (
    <div className="notice" style={{ marginBottom: 16, flexWrap: "wrap" }}>
      <Icon name="mail" size={17} style={{ flex: "none", marginTop: 2 }} />
      <div style={{ flex: "1 1 220px", minWidth: 0 }}>
        <b>Confirm your email to publish books.</b>
        <p className="small" style={{ marginTop: 3 }}>
          Your account is active. We still need to check that <b>{email}</b> is yours. Reading, clubs and the Studio work now.
        </p>
        {message && <p className="small" style={{ marginTop: 5 }}>{message}</p>}
        {error && <p className="error-text" style={{ marginTop: 5 }}>{error}</p>}
        {link && (
          <p className="small" style={{ marginTop: 6 }}>
            <Link href={link} className="btn btn-sm">Open confirmation link</Link>
          </p>
        )}
      </div>
      <button type="button" className="btn btn-sm" onClick={() => void send()} disabled={busy}>
        {busy ? "Sending…" : "Send a new link"}
      </button>
    </div>
  );
}
