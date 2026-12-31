"use client";

import { MimoCharacter } from "./mimo/MimoCharacter";
import type { MimoState } from "@/lib/mimoShared";

export type Mood = "idle" | "happy" | "think" | "wave" | "sleep";

const STATE: Record<Mood, MimoState> = {
  idle: "idle",
  happy: "celebration",
  think: "thinking",
  wave: "welcome",
  sleep: "idle",
};

const LABELS: Record<Mood, string> = {
  idle: "Mimo, the BookVerse companion",
  happy: "Mimo celebrates",
  think: "Mimo is thinking",
  wave: "Mimo waves hello",
  sleep: "Mimo is resting",
};

/**
 * Mimo — kept under the old `Mascot` name so every existing call site shows
 * the same official 3D character.
 */
export function Mascot({
  size = 72,
  mood = "idle",
  className = "",
  title,
}: {
  size?: number;
  mood?: Mood;
  className?: string;
  title?: string;
}) {
  return (
    <span className={`mimo-mascot ${className}`} title={title || LABELS[mood]} role="img" aria-label={title || LABELS[mood]}>
      <MimoCharacter state={STATE[mood]} size={size} decorative />
    </span>
  );
}
