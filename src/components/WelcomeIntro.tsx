"use client";

import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";

const KEY = "bookverse:welcomed";
const WORD = "BookVerse";

/**
 * Animated brand welcome. Shows once per browser session, then leaves.
 * Skipped when the reader asks for reduced motion.
 */
export function WelcomeIntro() {
  const [phase, setPhase] = useState<"hidden" | "visible" | "leaving">("hidden");

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(KEY) === "1";
    } catch {
      seen = false;
    }
    if (reduce) return;
    if (seen) {
      // Do not animate again, but keep the page reachable.
      return;
    }
    setPhase("visible");
    document.body.style.overflow = "hidden";
    const out = window.setTimeout(() => setPhase("leaving"), 2200);
    const done = window.setTimeout(() => {
      setPhase("hidden");
      document.body.style.overflow = "";
      try {
        window.sessionStorage.setItem(KEY, "1");
      } catch {
        /* storage blocked, show again next time */
      }
    }, 2950);
    return () => {
      window.clearTimeout(out);
      window.clearTimeout(done);
      document.body.style.overflow = "";
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      className={`intro${phase === "leaving" ? " intro-leaving" : ""}`}
      role="status"
      aria-label="Welcome to BookVerse"
    >
      <div className="intro-inner">
        <span className="intro-mark">
          <LogoMark size={76} />
        </span>
        <div className="intro-word" aria-hidden="true">
          {WORD.split("").map((letter, i) => (
            <span key={`${letter}-${i}`} style={{ animationDelay: `${0.35 + i * 0.055}s` }}>
              {letter}
            </span>
          ))}
        </div>
        <div className="intro-rule" />
        <div className="intro-tag">Every story deserves its reader</div>
      </div>
    </div>
  );
}
