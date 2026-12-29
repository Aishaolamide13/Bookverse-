"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";

/**
 * A friendly, dismissible guide that floats over public pages.
 * It links to real places in the app and never blocks the page.
 */
export function MimoGreeter() {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);

  // Collapse to a small button before the card covers the page for too long.
  useEffect(() => {
    const delay = window.matchMedia("(max-width: 720px)").matches ? 8000 : 12000;
    const timer = window.setTimeout(() => setOpen(false), delay);
    return () => window.clearTimeout(timer);
  }, []);

  // The home hero already introduces Mimo. Do not cover it with a second one.
  if (pathname === "/") return null;

  if (!open) {
    return (
      <button type="button" className="mimo-launcher" onClick={() => setOpen(true)} aria-label="Open Mimo, your BookVerse guide">
        <Mascot size={56} mood="wave" />
        <span>Mimo</span>
      </button>
    );
  }

  return (
    <aside className="mimo-greeter" aria-label="Mimo, your BookVerse guide">
      <div className="mimo-speech">
        <button type="button" className="mimo-close" onClick={() => setOpen(false)} aria-label="Close Mimo">
          <Icon name="close" size={13} />
        </button>
        <div className="eyebrow" style={{ marginBottom: 4 }}>Mimo · your book guide</div>
        <p className="serif mimo-hi">Hi, I&apos;m Mimo!</p>
        <p className="mimo-line">How can I help you today?</p>
        <div className="mimo-actions">
          <Link href="/dashboard/chat" className="btn btn-sm">Ask Mimo</Link>
          <Link href="/discover" className="btn btn-ghost btn-sm">Find a book</Link>
        </div>
      </div>
      <Mascot size={84} mood="wave" />
    </aside>
  );
}
