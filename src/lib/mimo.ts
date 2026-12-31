import { query } from "./db";
import { assistantProviderName, geminiConfigured } from "./gemini";
import {
  DEFAULT_CONTEXTUAL,
  DEFAULT_GREETINGS,
  DEFAULT_ONBOARDING,
  DEFAULT_SETTINGS,
  MIMO_STATES,
  defaultMimoAssets,
  type MimoAssets,
  type MimoConfig,
  type MimoContextual,
  type MimoGreetings,
  type MimoOnboardingStep,
  type MimoSettings,
  type MimoState,
} from "./mimoShared";

export type { MimoConfig, MimoState };

function cleanLines(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const lines = value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim().slice(0, 400))
    .filter(Boolean)
    .slice(0, 30);
  return lines.length ? lines : null;
}

export function sanitizeGreetings(input: unknown): MimoGreetings {
  const out: MimoGreetings = JSON.parse(JSON.stringify(DEFAULT_GREETINGS));
  if (!input || typeof input !== "object") return out;
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (!/^[a-z_]{2,24}$/.test(key)) continue;
    const lines = cleanLines(value);
    if (lines) out[key] = lines;
  }
  return out;
}

export function sanitizeContextual(input: unknown): MimoContextual {
  const keys = new Set([...Object.keys(DEFAULT_CONTEXTUAL), ...Object.keys(input && typeof input === "object" ? (input as object) : {})]);
  const out: MimoContextual = {};
  for (const key of keys) {
    if (!/^[a-z_]{2,32}$/.test(key)) continue;
    const custom = input && typeof input === "object" ? (input as Record<string, unknown>)[key] : undefined;
    out[key] = cleanLines(custom) ?? [...(DEFAULT_CONTEXTUAL[key] ?? DEFAULT_CONTEXTUAL.error)];
  }
  return out;
}

export function sanitizeOnboarding(input: unknown): MimoOnboardingStep[] {
  const base = DEFAULT_ONBOARDING.map((s) => ({ ...s }));
  if (!Array.isArray(input)) return base;
  return base.map((step, i) => {
    const raw = input[i];
    if (!raw || typeof raw !== "object") return step;
    const title = typeof (raw as { title?: unknown }).title === "string" ? ((raw as { title: string }).title).trim().slice(0, 120) : step.title;
    const text = typeof (raw as { text?: unknown }).text === "string" ? ((raw as { text: string }).text).trim().slice(0, 600) : step.text;
    return { title: title || step.title, text: text || step.text };
  });
}

export function sanitizeSettings(input: unknown): MimoSettings {
  const out = { ...DEFAULT_SETTINGS };
  if (!input || typeof input !== "object") return out;
  const raw = input as Record<string, unknown>;
  if (typeof raw.voiceDefault === "boolean") out.voiceDefault = raw.voiceDefault;
  if (typeof raw.greetingBubble === "boolean") out.greetingBubble = raw.greetingBubble;
  if (typeof raw.showPublicPages === "boolean") out.showPublicPages = raw.showPublicPages;
  if (typeof raw.bubbleSeconds === "number" && Number.isFinite(raw.bubbleSeconds)) {
    out.bubbleSeconds = Math.min(30, Math.max(3, Math.round(raw.bubbleSeconds)));
  }
  return out;
}

/** Live Mimo configuration: stored admin choices merged over safe defaults. */
export async function getMimoConfig(): Promise<MimoConfig> {
  let enabled = true;
  let greetings: MimoGreetings = JSON.parse(JSON.stringify(DEFAULT_GREETINGS));
  let contextual = sanitizeContextual(null);
  let onboarding = sanitizeOnboarding(null);
  let settings = { ...DEFAULT_SETTINGS };
  const assets: MimoAssets = defaultMimoAssets();

  try {
    const [settingsRows, assetRows] = await Promise.all([
      query<{ enabled: boolean; greetings: unknown; contextual: unknown; onboarding: unknown; settings: unknown }>(
        "select enabled, greetings, contextual, onboarding, settings from mimo_settings where id = 'global' limit 1",
      ).catch(() => []),
      query<{ state: string; image_file_id: string | null; video_file_id: string | null }>(
        "select state, image_file_id, video_file_id from mimo_assets",
      ).catch(() => []),
    ]);
    const row = settingsRows[0];
    if (row) {
      enabled = Boolean(row.enabled);
      greetings = sanitizeGreetings(row.greetings);
      contextual = sanitizeContextual(row.contextual);
      onboarding = sanitizeOnboarding(row.onboarding);
      settings = sanitizeSettings(row.settings);
    }
    for (const asset of assetRows) {
      if (!(MIMO_STATES.some((s) => s.id === asset.state))) continue;
      const state = asset.state as MimoState;
      if (asset.image_file_id) {
        assets[state].image = `/api/files/${asset.image_file_id}`;
        assets[state].imageCustom = true;
      }
      if (asset.video_file_id) {
        assets[state].video = `/api/files/${asset.video_file_id}`;
        assets[state].videoCustom = true;
      }
    }
  } catch {
    // Defaults keep Mimo working if the tables are not ready yet.
  }

  return {
    enabled,
    assets,
    greetings,
    contextual,
    onboarding,
    settings,
    configured: geminiConfigured(),
    providerName: assistantProviderName(),
  };
}
