"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";

type Phase = "closed" | "open" | "closing";

/**
 * A small chat-style greeter in the corner of public pages.
 * It slides in once, stays compact, and slides out again.
 * It never covers the page and never blocks a click.
 */
export function MimoGreeter() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("closed");
  const [dismissed, setDismissed] = useState(false);
  const closeTimer = useRef<number | null>(null);

  const close = () => {
    setPhase("closing");
    setDismissed(true);
  };

  // Intro: open after a short pause. Outro: close on its own after a few seconds.
  useEffect(() => {
    if (pathname === "/" || dismissed) return;
    if (window.sessionStorage.getItem("bv_mimo_greeted") === "1") return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intro = window.setTimeout(() => {
      setPhase("open");
      window.sessionStorage.setItem("bv_mimo_greeted", "1");
      closeTimer.current = window.setTimeout(close, reduce ? 6000 : 9000);
    }, 1400);

    return () => {
      window.clearTimeout(intro);
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, dismissed]);

  // Unmount after the outro animation ends.
  useEffect(() => {
    if (phase !== "closing") return;
    const done = window.setTimeout(() => setPhase("closed"), 220);
    return () => window.clearTimeout(done);
  }, [phase]);

  // The home hero already introduces Mimo. Do not cover it with a second one.
  if (pathname === "/") return null;

  return (
    <div className="mimo-widget-root">
      {phase !== "closed" && (
        <div className={`mimo-widget ${phase === "closing" ? "is-closing" : ""}`} role="dialog" aria-label="Mimo, your BookVerse guide">
          <div className="mimo-widget-head">
            <Mascot size={30} mood="wave" />
            <div style={{ minWidth: 0 }}>
              <b>Mimo</b>
              <span>Your book guide</span>
            </div>
            <button type="button" className="mimo-widget-close" onClick={close} aria-label="Close Mimo">
              <Icon name="close" size={13} />
            </button>
          </div>
          <div className="mimo-widget-body">
            <p>Hi, I&apos;m Mimo. How can I help you today?</p>
            <div className="mimo-widget-actions">
              <Link href="/dashboard/chat" className="btn btn-sm">Ask Mimo</Link>
              <Link href="/discover" className="btn btn-ghost btn-sm">Find a book</Link>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        className="mimo-fab"
        onClick={() => {
          if (closeTimer.current) window.clearTimeout(closeTimer.current);
          setDismissed(false);
          setPhase(phase === "open" ? "closing" : "open");
        }}
        aria-label={phase === "open" ? "Close Mimo" : "Open Mimo, your BookVerse guide"}
        aria-expanded={phase === "open"}
      >
        <Mascot size={40} mood={phase === "open" ? "happy" : "wave"} />
        <span className="mimo-fab-dot" aria-hidden="true" />
      </button>
    </div>
  );
}
