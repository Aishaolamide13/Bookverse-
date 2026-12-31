"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const LINKS: { href: string; label: string; group?: string }[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users", group: "People" },
  { href: "/admin/books", label: "Books" },
  { href: "/admin/payments", label: "Payments", group: "Money" },
  { href: "/admin/reports", label: "Reports", group: "Trust" },
  { href: "/admin/marketplace", label: "Marketplace", group: "Community" },
  { href: "/admin/clubs", label: "Reading clubs" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/mimo", label: "Mimo mascot", group: "System" },
  { href: "/admin/ai", label: "AI usage" },
  { href: "/admin/audit", label: "Audit log" },
];

export function AdminNav({ name, email }: { name: string; email: string }) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="adm-rail" aria-label="Admin menu">
      <Link href="/admin" className="adm-brand">
        <span className="adm-seal" aria-hidden="true">B</span>
        <span>
          BookVerse
          <small>Admin desk</small>
        </span>
      </Link>
      <nav className="adm-nav">
        {LINKS.map((link) => {
          const on = link.href === "/admin" ? pathname === "/admin" : pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <span key={link.href} style={{ display: "contents" }}>
              {link.group && <span className="adm-nav-label">{link.group}</span>}
              <Link href={link.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
                {link.label}
              </Link>
            </span>
          );
        })}
      </nav>
      <div className="adm-who">
        <b>{name}</b>
        <span>{email}</span>
        <button type="button" className="adm-signout" onClick={signOut} disabled={busy}>
          {busy ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
