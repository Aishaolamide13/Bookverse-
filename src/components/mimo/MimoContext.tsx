"use client";

import { createContext, useContext } from "react";
import type { MimoConfig, MimoState } from "@/lib/mimoShared";

export type MimoUser = {
  id: string;
  firstName: string;
  roles: string[];
  primaryRole: string;
  prefs: Record<string, unknown>;
} | null;

export type MimoBubble = { text: string; key: number; state: MimoState };

export type MimoRoleGroup = "reader" | "author" | "provider" | "publisher";

export type MimoContextValue = {
  config: MimoConfig;
  user: MimoUser;
  state: MimoState;
  paused: boolean;
  hidden: boolean;
  open: boolean;
  voiceOn: boolean;
  bubble: MimoBubble | null;
  roleGroup: MimoRoleGroup;
  /** Play a state. With `ms`, return to the page's natural state afterwards. */
  playState(state: MimoState, ms?: number): void;
  /** React to an actual app event. Unknown keys are ignored. */
  react(event: string, vars?: Record<string, string>): void;
  showBubble(text: string, state?: MimoState, durationMs?: number): void;
  dismissBubble(): void;
  setOpen(v: boolean): void;
  hideMimo(): void;
  unhideMimo(): void;
  setVoiceOn(v: boolean): void;
  savePrefs(patch: Record<string, unknown>): void;
};

export const MimoCtx = createContext<MimoContextValue | null>(null);

export function useMimo(): MimoContextValue {
  const value = useContext(MimoCtx);
  if (!value) throw new Error("Mimo is only available inside MimoProvider.");
  return value;
}

export function useMimoOptional(): MimoContextValue | null {
  return useContext(MimoCtx);
}

/** Send an event from anywhere in the app to the floating Mimo. */
export function emitMimoEvent(event: string, vars?: Record<string, string>): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("mimo:event", { detail: { event, vars } }));
}

/** Show or hide the floating Mimo from a settings control. */
export function setMimoHidden(hidden: boolean): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("mimo:visibility", { detail: { hidden } }));
}
