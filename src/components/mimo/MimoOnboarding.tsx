"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { MIMO_INTENTS } from "@/lib/mimoShared";
import { useMimo } from "./MimoContext";
import { MimoCharacter } from "./MimoCharacter";

type Rect = { top: number; left: number; width: number; height: number };

/**
 * Guided onboarding led by Mimo. Four short steps, a spotlight on the
 * relevant part of the page, back/next/skip controls and a progress indicator.
 * Completion is saved on the account so it is not shown again.
 */
export function MimoOnboarding({ onDone }: { onDone: (intent?: string) => void }) {
  const { config, user } = useMimo();
  const steps = config.onboarding;
  const [index, setIndex] = useState(0);
  const [intent, setIntent] = useState<string>("");
  const [rect, setRect] = useState<Rect | null>(null);
  const total = Math.max(1, steps.length);
  const step = steps[Math.min(index, steps.length - 1)] ?? { title: "Welcome to BookVerse", text: "Hi! I'm Mimo, your BookVerse companion." };
  const currentIntent = MIMO_INTENTS.find((item) => item.id === intent) || null;

  const selectorFor = useCallback(
    (stepIndex: number, intentId: string): string | null => {
      if (stepIndex === 1) return '[data-mimo-tour="start"]';
      if (stepIndex === 3) {
        const chosen = MIMO_INTENTS.find((item) => item.id === intentId);
        if (chosen) return `a[href="${chosen.href}"]`;
        return '[data-mimo-tour="start"]';
      }
      return null;
    },
    [],
  );

  // Measure and track the highlighted element.
  useEffect(() => {
    const selector = selectorFor(index, intent);
    if (!selector) {
      setRect(null);
      return;
    }
    const measure = () => {
      const el = document.querySelector(selector) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) {
        setRect(null);
        return;
      }
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const el = document.querySelector(selector) as HTMLElement | null;
    if (el) {
      try {
        el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
      } catch {
        el.scrollIntoView();
      }
    }
    const first = window.setTimeout(measure, 360);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [index, intent, selectorFor]);

  // Escape skips the tour so nobody is trapped.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone(intent || undefined);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [intent, onDone]);

  const last = index >= steps.length - 1;

  return (
    <div className="mimo-tour" role="dialog" aria-modal="true" aria-labelledby="mimo-tour-title">
      {rect ? (
        <div
          className="mimo-tour-ring"
          aria-hidden="true"
          style={{
            top: Math.max(6, rect.top - 8),
            left: Math.max(6, rect.left - 8),
            width: rect.width + 16,
            height: rect.height + 16,
          }}
        />
      ) : (
        <div className="mimo-tour-backdrop" aria-hidden="true" />
      )}

      <div className="mimo-tour-card">
        <div className="mimo-tour-art">
          <MimoCharacter state={index === 0 ? "welcome" : "explaining"} size={128} eager />
        </div>
        <div className="mimo-tour-content">
          <div className="mimo-tour-top">
            <span className="mimo-tour-kicker">Mimo&apos;s quick tour</span>
            <button type="button" className="mimo-tour-x" onClick={() => onDone(intent || undefined)} aria-label="Skip tutorial">
              <Icon name="close" size={15} />
            </button>
          </div>
          <div className="mimo-tour-dots" aria-label={`Step ${index + 1} of ${total}`}>
            {steps.map((_, i) => (
              <span key={i} className={i === index ? "on" : i < index ? "done" : ""} />
            ))}
            <em>
              Step {index + 1} of {total}
            </em>
          </div>
          <h2 id="mimo-tour-title">{step.title}</h2>
          <p aria-live="polite">{step.text}</p>

          {index === 2 && (
            <div className="mimo-tour-intents" role="group" aria-label="Choose what you want to do">
              {MIMO_INTENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`mimo-tour-intent ${intent === item.id ? "on" : ""}`}
                  aria-pressed={intent === item.id}
                  onClick={() => setIntent(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {index === 3 && currentIntent && (
            <p className="mimo-tour-pick">
              Great. I highlighted the next place to go for this. You can always ask me for help later.
            </p>
          )}

          <div className="mimo-tour-actions">
            <button
              type="button"
              className="mimo-tour-ghost"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
            >
              <Icon name="back" size={15} /> Back
            </button>
            <div className="mimo-tour-right">
              <button type="button" className="mimo-tour-skip" onClick={() => onDone(intent || undefined)}>
                Skip tutorial
              </button>
              {last ? (
                <button type="button" className="mimo-tour-next" onClick={() => onDone(intent || undefined)}>
                  Finish onboarding <Icon name="check" size={15} />
                </button>
              ) : (
                <button type="button" className="mimo-tour-next" onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))}>
                  Next <Icon name="arrow" size={15} />
                </button>
              )}
            </div>
          </div>
          {user && (
            <div className="mimo-tour-fine">You will not see this tour again unless you ask for it.</div>
          )}
        </div>
      </div>
    </div>
  );
}
