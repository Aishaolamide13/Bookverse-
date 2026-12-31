"use client";

/**
 * Mimo speech adapter.
 *
 * The first provider is the browser's built-in speech synthesis, which costs
 * nothing and needs no key. A premium server-side provider can be added later
 * behind `speak()` without changing any UI code: the server would return audio
 * for a line, and this module would play it. API keys never belong in the
 * browser.
 */

export type SpeakOptions = {
  /** Preferred voice URI saved in the user's preferences. */
  voiceURI?: string | null;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
};

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function listVoices(): SpeechSynthesisVoice[] {
  if (!speechSupported()) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
}

/** Pick a warm, natural English voice. Saved preference wins. */
export function pickVoice(preferredURI?: string | null): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }
  const en = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const pool = en.length ? en : voices;
  const score = (v: SpeechSynthesisVoice) => {
    const name = `${v.name} ${v.voiceURI}`.toLowerCase();
    let s = 0;
    if (/natural|neural|premium|enhanced/.test(name)) s += 6;
    if (/google/.test(name)) s += 4;
    if (/samantha|serena|sonia|libby|aria|jenny|zira|female|karen|moira|tessa/.test(name)) s += 3;
    if (v.lang.toLowerCase().startsWith("en-ng")) s += 3;
    if (/en-gb|en-us|en-ng/.test(v.lang.toLowerCase())) s += 1;
    if (v.localService) s += 1;
    return s;
  };
  return [...pool].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/** Strip markdown so the voice reads clean prose. */
export function speechText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#*_`>]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\n{2,}/g, ". ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

export function stopSpeaking(): void {
  if (!speechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // The browser can refuse while it is loading voices.
  }
}

/** Speak a line out loud. Only call after an explicit user action or permission. */
export function speak(text: string, options: SpeakOptions = {}): boolean {
  if (!speechSupported()) {
    options.onError?.();
    return false;
  }
  const clean = speechText(text);
  if (!clean) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    const voice = pickVoice(options.voiceURI);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || "en-GB";
    utterance.rate = 1;
    utterance.pitch = 1.08;
    utterance.volume = 1;
    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => {
      options.onEnd?.();
      options.onError?.();
    };
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.();
    return false;
  }
}
