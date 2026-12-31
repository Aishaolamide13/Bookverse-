"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { MimoCharacter } from "@/components/mimo/MimoCharacter";
import {
  DEFAULT_GREETINGS,
  DEFAULT_ONBOARDING,
  MIMO_CONTEXT,
  MIMO_STATES,
  defaultMimoAssets,
  type MimoAsset,
  type MimoConfig,
  type MimoState,
} from "@/lib/mimoShared";

const GREETING_LABELS: Record<string, string> = {
  morning: "Morning (local time)",
  afternoon: "Afternoon",
  evening: "Evening",
  generic: "General (rotates with time greetings)",
  noName: "When no first name is known",
  reader: "Readers",
  author: "Authors",
  editor: "Editors and service providers",
  publisher: "Publishers",
  designer: "Designers",
  promoter: "Promoters",
  reviewer: "Reviewers",
};

const GREETING_ORDER = [
  "morning",
  "afternoon",
  "evening",
  "generic",
  "noName",
  "reader",
  "author",
  "editor",
  "publisher",
  "designer",
  "promoter",
  "reviewer",
];

function lines(value: string[] | undefined, fallback: string[]): string {
  return (value && value.length ? value : fallback).join("\n");
}

export function MimoAdmin({ initialConfig }: { initialConfig: MimoConfig }) {
  const [config, setConfig] = useState<MimoConfig>(initialConfig);
  const [greetings, setGreetings] = useState<Record<string, string[]>>(initialConfig.greetings);
  const [contextual, setContextual] = useState<Record<string, string[]>>(initialConfig.contextual);
  const [onboarding, setOnboarding] = useState(initialConfig.onboarding);
  const [settings, setSettings] = useState(initialConfig.settings);
  const [enabled, setEnabled] = useState(initialConfig.enabled);
  const [saving, setSaving] = useState(false);
  const [busyKey, setBusyKey] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function uploadAsset(state: MimoState, kind: "image" | "video", file: File | undefined) {
    if (!file) return;
    setBusyKey(`${state}:${kind}`);
    setError("");
    setStatus("");
    try {
      const form = new FormData();
      form.set("state", state);
      form.set("kind", kind);
      form.set("file", file);
      const res = await fetch("/api/admin/mimo/assets", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The file could not be uploaded.");
      setConfig((prev) => ({
        ...prev,
        assets: {
          ...prev.assets,
          [state]: {
            ...prev.assets[state],
            ...(kind === "video" ? { video: data.url as string, videoCustom: true } : { image: data.url as string, imageCustom: true }),
          },
        },
      }));
      setStatus(`${state} ${kind} uploaded. It is live now.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The file could not be uploaded.");
    } finally {
      setBusyKey("");
    }
  }

  async function removeAsset(state: MimoState, kind: "image" | "video") {
    setBusyKey(`${state}:${kind}`);
    setError("");
    setStatus("");
    try {
      const res = await fetch(`/api/admin/mimo/assets/${state}?kind=${kind}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The asset could not be removed.");
      const fallback = defaultMimoAssets()[state];
      setConfig((prev) => ({
        ...prev,
        assets: {
          ...prev.assets,
          [state]: {
            ...prev.assets[state],
            ...(kind === "video"
              ? { video: null, videoCustom: false }
              : { image: fallback.image, imageCustom: false }),
          },
        },
      }));
      setStatus(`${state} ${kind} removed. The fallback is in use.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The asset could not be removed.");
    } finally {
      setBusyKey("");
    }
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const res = await fetch("/api/admin/mimo/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, greetings, contextual, onboarding, settings }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save the Mimo settings.");
      if (data.config) setConfig(data.config);
      setStatus("Mimo settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the Mimo settings.");
    } finally {
      setSaving(false);
    }
  }

  function setAssetLocal(state: MimoState, patch: Partial<MimoAsset>) {
    setConfig((prev) => ({ ...prev, assets: { ...prev.assets, [state]: { ...prev.assets[state], ...patch } } }));
  }

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Mascot and assistant</span>
          <h1>Mimo, in the spotlight.</h1>
          <p>
            Upload the eight animation states, replace static images, and edit what Mimo says. Files are stored in BookVerse storage.
            Missing animations fall back to the image, and every state always has a built-in image.
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {status && <span className="adm-pill">{status}</span>}
        </div>
      </div>

      {error && <div className="notice notice-bad" role="alert" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="adm-card">
        <h2>Global controls</h2>
        <div className="adm-mimo-toggles">
          <label className="adm-mimo-check">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
            <span>
              <b>Mimo is switched on</b>
              <small>Off hides the floating assistant, onboarding and chat for everyone.</small>
            </span>
          </label>
          <label className="adm-mimo-check">
            <input type="checkbox" checked={settings.showPublicPages} onChange={(e) => setSettings((s) => ({ ...s, showPublicPages: e.target.checked }))} />
            <span>
              <b>Show Mimo on public pages</b>
              <small>Signed-out visitors see Mimo with a generic greeting and ready-made help.</small>
            </span>
          </label>
          <label className="adm-mimo-check">
            <input type="checkbox" checked={settings.greetingBubble} onChange={(e) => setSettings((s) => ({ ...s, greetingBubble: e.target.checked }))} />
            <span>
              <b>Greeting speech bubble</b>
              <small>Mimo waves and shows one greeting when a page opens, once per page per visit.</small>
            </span>
          </label>
          <label className="adm-mimo-check">
            <input type="checkbox" checked={settings.voiceDefault} onChange={(e) => setSettings((s) => ({ ...s, voiceDefault: e.target.checked }))} />
            <span>
              <b>Voice on for new users</b>
              <small>Off by default. Voice never plays until the user turns it on or presses Speak.</small>
            </span>
          </label>
          <label className="adm-mimo-field">
            <span>Greeting bubble time (seconds)</span>
            <input
              type="number"
              min={3}
              max={30}
              value={settings.bubbleSeconds}
              onChange={(e) => setSettings((s) => ({ ...s, bubbleSeconds: Math.min(30, Math.max(3, Number(e.target.value) || 9)) }))}
            />
          </label>
        </div>
      </div>

      <div className="adm-card">
        <h2>Animation states</h2>
        <p className="adm-muted" style={{ marginBottom: 12 }}>
          Images: PNG, JPG or WebP, up to 5 MB. Animations: muted looping MP4 or WebM, up to 4 MB, square, 512 to 1024 px.
          The built-in image is used until you upload a replacement.
        </p>
        <div className="adm-mimo-grid">
          {MIMO_STATES.map((item) => {
            const asset = config.assets[item.id];
            const busyImage = busyKey === `${item.id}:image`;
            const busyVideo = busyKey === `${item.id}:video`;
            return (
              <article key={item.id} className="adm-mimo-card">
                <div className="adm-mimo-preview">
                  <MimoCharacter state={item.id} size={148} assets={config.assets} paused={false} eager />
                </div>
                <div className="adm-mimo-meta">
                  <div className="adm-mimo-title">
                    <h3>{item.label}</h3>
                    <code>mimo-{item.id}</code>
                  </div>
                  <p className="adm-muted">{item.trigger}</p>
                  <div className="adm-mimo-tags">
                    <span className={`adm-pill ${asset.imageCustom ? "" : "adm-pill--muted"}`}>
                      {asset.imageCustom ? "Image uploaded" : "Built-in image"}
                    </span>
                    <span className={`adm-pill ${asset.videoCustom ? "adm-pill--gold" : "adm-pill--muted"}`}>
                      {asset.videoCustom ? "Video uploaded" : "Image fallback"}
                    </span>
                  </div>
                  <div className="adm-mimo-actions">
                    <label className="adm-btn" aria-disabled={Boolean(busyKey)}>
                      <Icon name="upload" size={13} /> {busyImage ? "Uploading..." : asset.imageCustom ? "Replace image" : "Upload image"}
                      <input
                        type="file"
                        hidden
                        accept="image/png,image/jpeg,image/webp"
                        disabled={Boolean(busyKey)}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void uploadAsset(item.id, "image", file);
                        }}
                      />
                    </label>
                    <label className="adm-btn" aria-disabled={Boolean(busyKey)}>
                      <Icon name="image" size={13} /> {busyVideo ? "Uploading..." : asset.videoCustom ? "Replace animation" : "Upload animation"}
                      <input
                        type="file"
                        hidden
                        accept="video/mp4,video/webm"
                        disabled={Boolean(busyKey)}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          void uploadAsset(item.id, "video", file);
                        }}
                      />
                    </label>
                    {asset.imageCustom && (
                      <button type="button" className="adm-btn adm-btn--ox" onClick={() => void removeAsset(item.id, "image")} disabled={Boolean(busyKey)}>
                        Remove image
                      </button>
                    )}
                    {asset.videoCustom && (
                      <button type="button" className="adm-btn adm-btn--ox" onClick={() => void removeAsset(item.id, "video")} disabled={Boolean(busyKey)}>
                        Remove animation
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className="adm-mimo-reset"
                    onClick={() => {
                      const d = defaultMimoAssets()[item.id];
                      setAssetLocal(item.id, d);
                      setStatus("Local preview reset. Use Remove on the server to delete uploaded files.");
                    }}
                  >
                    Reset preview to built-in image
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <div className="adm-card">
        <h2>Greeting messages</h2>
        <p className="adm-muted" style={{ marginBottom: 12 }}>
          One message per line. {"{firstName}"} is replaced with the signed-in user&apos;s first name. Mimo rotates lines so the same greeting does not repeat every time.
        </p>
        <div className="adm-mimo-fields">
          {GREETING_ORDER.map((key) => (
            <label key={key} className="adm-mimo-field">
              <span>{GREETING_LABELS[key] || key}</span>
              <textarea
                rows={2}
                value={lines(greetings[key], DEFAULT_GREETINGS[key] || [])}
                onChange={(e) => setGreetings((g) => ({ ...g, [key]: e.target.value.split("\n") }))}
                maxLength={2400}
              />
            </label>
          ))}
        </div>
      </div>

      <div className="adm-card">
        <h2>Contextual messages</h2>
        <p className="adm-muted" style={{ marginBottom: 12 }}>
          Shown only after a real event in the app. One message per line. {"{firstName}"} is replaced with the user&apos;s first name.
        </p>
        <div className="adm-mimo-fields">
          {MIMO_CONTEXT.map((item) => (
            <label key={item.key} className="adm-mimo-field">
              <span>
                {item.label} <em className="adm-muted">({item.state} animation)</em>
              </span>
              <textarea
                rows={2}
                value={(contextual[item.key]?.length ? contextual[item.key] : [""]).join("\n")}
                onChange={(e) => setContextual((c) => ({ ...c, [item.key]: e.target.value.split("\n") }))}
                maxLength={2400}
              />
            </label>
          ))}
        </div>
      </div>

      <div className="adm-card">
        <h2>Onboarding messages</h2>
        <p className="adm-muted" style={{ marginBottom: 12 }}>
          Four steps shown once to each signed-in user. Step 1 uses the welcome animation. Steps 2 to 4 use the explaining animation and highlight the matching part of the page.
        </p>
        <div className="adm-mimo-fields">
          {DEFAULT_ONBOARDING.map((fallback, i) => {
            const step = onboarding[i] ?? fallback;
            return (
              <div key={i} className="adm-mimo-field">
                <span>
                  Step {i + 1} <em className="adm-muted">({i === 0 ? "welcome" : "explaining"} animation)</em>
                </span>
                <input
                  type="text"
                  value={step.title}
                  maxLength={120}
                  aria-label={`Step ${i + 1} title`}
                  onChange={(e) =>
                    setOnboarding((list) => list.map((s, j) => (j === i ? { ...s, title: e.target.value } : s)))
                  }
                />
                <textarea
                  rows={2}
                  value={step.text}
                  maxLength={600}
                  aria-label={`Step ${i + 1} message`}
                  onChange={(e) =>
                    setOnboarding((list) => list.map((s, j) => (j === i ? { ...s, text: e.target.value } : s)))
                  }
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="adm-mimo-savebar">
        <span className="adm-muted">
          {status || "Changes to messages and global controls take effect after you save. Asset uploads are live immediately."}
        </span>
        <button type="button" className="adm-btn adm-btn--gold" onClick={() => void save()} disabled={saving}>
          {saving ? "Saving..." : "Save Mimo settings"}
        </button>
      </div>
    </>
  );
}
