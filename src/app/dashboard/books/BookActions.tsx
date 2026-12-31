"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { emitMimoEvent } from "@/components/mimo/MimoContext";

export function BookActions({ id, status, hasManuscript }: { id: string; status: string; hasManuscript: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function act(action: "publish" | "unpublish" | "draft" | "delete") {
    if (busy) return;
    setBusy(action);
    setError("");
    try {
      const res = await fetch(`/api/books/${id}`, {
        method: action === "delete" ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: action === "delete" ? undefined : JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update the book.");
      setConfirming(false);
      if (action === "publish") emitMimoEvent("published");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the book.");
      emitMimoEvent("error");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="stack" style={{ gap: 6, alignItems: "flex-end" }}>
      <div className="row wrap" style={{ gap: 6, justifyContent: "flex-end" }}>
        {status === "published" ? (
          <button className="btn btn-ghost btn-sm" onClick={() => act("unpublish")} disabled={Boolean(busy)}>
            {busy === "unpublish" ? "Working…" : "Unpublish"}
          </button>
        ) : (
          <button
            className="btn btn-sm"
            onClick={() => act("publish")}
            disabled={Boolean(busy)}
            title="The book needs a cover, a full description, a manuscript and a sample chapter."
          >
            {busy === "publish" ? "Publishing…" : "Publish"}
          </button>
        )}
        <button className="icon-btn" aria-label="Delete book" onClick={() => setConfirming(true)} disabled={Boolean(busy)}>
          <Icon name="trash" size={14} />
        </button>
      </div>
      {confirming && (
        <div className="notice notice-bad" style={{ maxWidth: 300, flexDirection: "column", gap: 8, alignItems: "stretch" }}>
          <span className="small">Delete this book and its file references? This cannot be undone.</span>
          <div className="row" style={{ gap: 6, justifyContent: "flex-end" }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>Cancel</button>
            <button className="btn btn-danger btn-sm" onClick={() => act("delete")} disabled={busy === "delete"}>
              {busy === "delete" ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>
      )}
      {status !== "published" && <span className="tiny muted">Needs a cover, description, manuscript and sample to publish</span>}
      {error && <span className="error-text" style={{ maxWidth: 280 }}>{error}</span>}
    </div>
  );
}
