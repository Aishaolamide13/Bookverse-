"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MarkAllRead() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-ghost btn-sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/notifications/read", { method: "POST" }).catch(() => {});
        router.refresh();
        setBusy(false);
      }}
    >
      {busy ? "Marking…" : "Mark all as read"}
    </button>
  );
}
