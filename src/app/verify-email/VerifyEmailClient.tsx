"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function VerifyEmailClient({ token }: { token: string }) {
  const [state, setState] = useState<"working" | "ok" | "error">("working");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/verify/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!alive) return;
        if (res.ok) setState("ok");
        else {
          setState("error");
          setMessage(data.error || "This link did not work. Ask for a new one.");
        }
      })
      .catch(() => {
        if (!alive) return;
        setState("error");
        setMessage("We could not reach BookVerse. Check your connection and try again.");
      });
    return () => {
      alive = false;
    };
  }, [token]);

  if (state === "working") return <p className="small muted">Checking your link…</p>;
  if (state === "ok") {
    return (
      <div className="stack" style={{ gap: 12 }}>
        <div className="notice notice-good"><b>Your email is confirmed.</b> Publishing is now open to you.</div>
        <Link href="/dashboard" className="btn btn-block">Go to my dashboard</Link>
      </div>
    );
  }
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="notice notice-bad">{message}</div>
      <Link href="/dashboard" className="btn btn-block btn-ghost">Go to my dashboard</Link>
    </div>
  );
}
