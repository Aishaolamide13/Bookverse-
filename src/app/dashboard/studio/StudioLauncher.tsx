"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TEMPLATES } from "@/lib/studio";
import { DesignThumb } from "@/components/DesignView";
import { Icon } from "@/components/Icon";

export function StudioLauncher() {
  const router = useRouter();
  const [creating, setCreating] = useState("");
  const [error, setError] = useState("");

  async function create(templateId?: string) {
    if (creating) return;
    setCreating(templateId ?? "blank");
    setError("");
    try {
      const res = await fetch("/api/studio/designs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create the design.");
      router.push(`/dashboard/studio/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the design.");
      setCreating("");
    }
  }

  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="spread wrap" style={{ gap: 10 }}>
        <div>
          <h2 style={{ fontSize: 24 }}>Start from a template</h2>
          <p className="small muted">Fifteen art-directed layouts. Every element stays editable.</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => void create()} disabled={Boolean(creating)}>
          <Icon name="plus" size={14} /> Blank canvas
        </button>
      </div>
      {error && <div className="notice notice-bad">{error}</div>}
      <div className="grid grid-4" style={{ gap: 14 }}>
        {TEMPLATES.map((template) => (
          <button
            key={template.id}
            className="card card-hover"
            onClick={() => void create(template.id)}
            disabled={Boolean(creating)}
            style={{ padding: 10, textAlign: "left", border: "1px solid var(--line)" }}
          >
            <DesignThumb data={template.data} rounded={8} />
            <div className="spread" style={{ marginTop: 8, gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.3 }}>{template.name}</span>
              <span className="tiny muted" style={{ flex: "none" }}>{creating === template.id ? "…" : "+"}</span>
            </div>
            <div className="tiny muted">{template.category}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
