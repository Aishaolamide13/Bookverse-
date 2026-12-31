"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

/** Signs the reader out and returns to the home page. */
export function SignOutButton({
  className = "ah-dash-iconbtn",
  label = "Sign out",
  showLabel = false,
}: {
  className?: string;
  label?: string;
  showLabel?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/");
    router.refresh();
  }

  return (
    <button type="button" onClick={signOut} disabled={busy} className={className} aria-label={label} title={label}>
      <Icon name="logout" size={17} />
      {showLabel && <span>{busy ? "Signing out…" : label}</span>}
    </button>
  );
}
