"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

async function post(url: string, body: Record<string, unknown>): Promise<string | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return data.error || "That did not work.";
    return null;
  } catch {
    return "Network problem. Try again.";
  }
}

export function BookModeration({ bookId, status }: { bookId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(action: "take_down" | "restore") {
    if (busy) return;
    if (action === "take_down" && !window.confirm("Take this book off the shelf? Readers will not see it until it is restored.")) return;
    setBusy(true);
    setError("");
    const err = await post(`/api/admin/books/${bookId}`, { action });
    setBusy(false);
    if (err) setError(err);
    else router.refresh();
  }

  return (
    <div>
      {status === "suspended" ? (
        <button className="adm-btn" onClick={() => run("restore")} disabled={busy}>{busy ? "Working…" : "Restore to shelf"}</button>
      ) : (
        <button className="adm-btn adm-btn--ox" onClick={() => run("take_down")} disabled={busy}>{busy ? "Working…" : "Take down"}</button>
      )}
      {error && <div className="adm-error">{error}</div>}
    </div>
  );
}

export function ReportDecision({ reportId, status }: { reportId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(next: "resolved" | "dismissed" | "open") {
    if (busy) return;
    setBusy(true);
    setError("");
    const err = await post(`/api/admin/reports/${reportId}`, { status: next });
    setBusy(false);
    if (err) setError(err);
    else router.refresh();
  }

  return (
    <div>
      {status === "open" ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className="adm-btn" onClick={() => run("resolved")} disabled={busy}>Resolved</button>
          <button className="adm-btn adm-btn--ox" onClick={() => run("dismissed")} disabled={busy}>Dismiss</button>
        </div>
      ) : (
        <button className="adm-btn" onClick={() => run("open")} disabled={busy}>Reopen</button>
      )}
      {error && <div className="adm-error">{error}</div>}
    </div>
  );
}
