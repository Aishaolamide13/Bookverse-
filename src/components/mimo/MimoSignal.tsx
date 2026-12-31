"use client";

import { useEffect, useRef } from "react";
import { useMimo } from "./MimoContext";

/**
 * Fires a real contextual reaction once when a page renders with a true state
 * (for example an empty library). It never invents an event.
 */
export function MimoSignal({
  event,
  vars,
  once,
}: {
  event: string;
  vars?: Record<string, string>;
  once?: string;
}) {
  const { react } = useMimo();
  const fired = useRef(false);
  const varsKey = vars ? JSON.stringify(vars) : "";

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    if (once) {
      try {
        const key = `mimo:signal:${once}`;
        if (window.sessionStorage.getItem(key) === "1") return;
        window.sessionStorage.setItem(key, "1");
      } catch {
        // The reaction still shows once for this mount.
      }
    }
    const timer = window.setTimeout(() => react(event, vars), 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, once, varsKey]);

  return null;
}
