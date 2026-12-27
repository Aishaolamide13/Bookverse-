"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";

export function DesignActions({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function duplicate() {
    setBusy("duplicate");
    const res = await fetch(`/api/studio/designs/${id}/duplicate`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) router.push(`/dashboard/studio/${data.id}`);
    else setBusy("");
  }

  async function remove() {
    setBusy("delete");
    await fetch(`/api/studio/designs/${id}`, { method: "DELETE" });
    router.refresh();
    setBusy("");
    setConfirming(false);
  }

  if (confirming) {
    return (
      <span className="row" style={{ gap: 4 }}>
        <button className="btn btn-danger btn-sm" onClick={() => void remove()} disabled={busy === "delete"}>{busy === "delete" ? "…" : "Delete"}</button>
        <button className="icon-btn" onClick={() => setConfirming(false)} aria-label="Cancel" style={{ width: 30, height: 30 }}><Icon name="close" size={13} /></button>
      </span>
    );
  }

  return (
    <span className="row" style={{ gap: 4 }}>
      <button className="icon-btn" title="Duplicate" aria-label="Duplicate design" onClick={() => void duplicate()} disabled={Boolean(busy)} style={{ width: 30, height: 30 }}>
        <Icon name="duplicate" size={13} />
      </button>
      <button className="icon-btn" title="Delete" aria-label="Delete design" onClick={() => setConfirming(true)} disabled={Boolean(busy)} style={{ width: 30, height: 30 }}>
        <Icon name="trash" size={13} />
      </button>
    </span>
  );
}
