"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import { ElementBody, elementStyle, textureCss } from "@/components/DesignView";
import { STICKERS, STUDIO_ASSETS, TEMPLATES, type DesignData, type DesignElement } from "@/lib/studio";
import { exportDesign } from "@/lib/exportDesign";

type Props = { id: string; initialTitle: string; initialData: DesignData; template: string };

const uid = () => `el_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

function PreviewSurface({ data }: { data: DesignData }) {
  const [width, setWidth] = useState(560);
  useEffect(() => {
    const compute = () => setWidth(Math.min(window.innerWidth * 0.86, 720));
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);
  const height = Math.min(width * (data.height / data.width), window.innerHeight * 0.7);
  const finalWidth = height < width * (data.height / data.width) ? height * (data.width / data.height) : width;
  return (
    <div style={{ width: finalWidth, position: "relative", overflow: "hidden", background: data.background.color }}>
      <div style={{ width: data.width, height: data.height, transform: `scale(${finalWidth / data.width})`, transformOrigin: "top left", position: "relative", background: data.background.type === "gradient" ? `linear-gradient(${data.background.angle}deg, ${data.background.from}, ${data.background.to})` : data.background.color }}>
        <div style={{ position: "absolute", inset: 0, ...textureCss(data.texture) }} />
        {data.elements.map((el) => (
          <div key={el.id} style={elementStyle(el)}><ElementBody el={el} /></div>
        ))}
      </div>
    </div>
  );
}

export function StudioEditor({ id, initialTitle, initialData }: Props) {
  const router = useRouter();
  const [data, setData] = useState<DesignData>(initialData);
  const [title, setTitle] = useState(initialTitle);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [past, setPast] = useState<DesignData[]>([]);
  const [future, setFuture] = useState<DesignData[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [scale, setScale] = useState(0.5);
  const [preview, setPreview] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState("");
  const [assetsOpen, setAssetsOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(false);
  const [drag, setDrag] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploadTarget, setUploadTarget] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const movedRef = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  const dragRef = useRef<{
    id: string;
    mode: "move" | "resize";
    startX: number;
    startY: number;
    orig: DesignElement;
    snapshot: DesignData;
  } | null>(null);
  const viewScale = scale * zoom;
  const viewScaleRef = useRef(viewScale);
  viewScaleRef.current = viewScale;
  const fileRef = useRef<HTMLInputElement>(null);
  const selected = useMemo(() => data.elements.find((el) => el.id === selectedId) ?? null, [data.elements, selectedId]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      const next = Math.min((rect.width - 40) / data.width, (rect.height - 40) / data.height);
      setScale(Math.max(0.12, Math.min(1, next)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [data.width, data.height]);

  const commit = useCallback(
    (next: DesignData, record = true) => {
      setData((current) => {
        if (record) {
          setPast((p) => [...p.slice(-39), current]);
          setFuture([]);
        }
        return next;
      });
      setDirty(true);
      setStatus("");
    },
    [],
  );

  const updateElement = useCallback(
    (elementId: string, patch: Partial<DesignElement>, record = true) => {
      setData((current) => {
        const next = { ...current, elements: current.elements.map((el) => (el.id === elementId ? { ...el, ...patch } : el)) };
        if (record) {
          setPast((p) => [...p.slice(-39), current]);
          setFuture([]);
        }
        return next;
      });
      setDirty(true);
      setStatus("");
    },
    [],
  );

  const addElement = useCallback(
    (element: DesignElement) => {
      commit({ ...data, elements: [...data.elements, element] });
      setSelectedId(element.id);
      // On phones the properties panel would cover the canvas. Keep it closed so the
      // floating action bar (Replace / Duplicate / Delete) stays visible.
      if (typeof window !== "undefined" && window.matchMedia("(min-width: 901px)").matches) setRightOpen(true);
    },
    [commit, data],
  );

  function undo() {
    setPast((p) => {
      if (!p.length) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [data, ...f].slice(0, 40));
      setData(previous);
      setDirty(true);
      return p.slice(0, -1);
    });
  }

  function redo() {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setPast((p) => [...p, data].slice(-40));
      setData(next);
      setDirty(true);
      return f.slice(1);
    });
  }

  async function save(): Promise<boolean> {
    if (saving) return false;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/studio/designs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, data }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not save the design.");
      setDirty(false);
      setStatus("Saved just now");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the design.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      } else if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      } else if (meta && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      } else if ((event.key === "Delete" || event.key === "Backspace") && selectedId) {
        event.preventDefault();
        commit({ ...data, elements: data.elements.filter((el) => el.id !== selectedId) });
        setSelectedId(null);
      } else if (selectedId && event.key.startsWith("Arrow")) {
        event.preventDefault();
        const step = event.shiftKey ? 10 : 1;
        const el = data.elements.find((e) => e.id === selectedId);
        if (!el) return;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        updateElement(selectedId, { x: el.x + dx, y: el.y + dy });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, selectedId, past, future]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (!drag) return;
    const move = (event: PointerEvent) => {
      const info = dragRef.current;
      if (!info) return;
      const dx = (event.clientX - info.startX) / viewScaleRef.current;
      const dy = (event.clientY - info.startY) / viewScaleRef.current;
      if (Math.abs(event.clientX - info.startX) > 4 || Math.abs(event.clientY - info.startY) > 4) movedRef.current = true;
      setData((current) => ({
        ...current,
        elements: current.elements.map((el) => {
          if (el.id !== info.id) return el;
          if (info.mode === "move") {
            let x = Math.round(info.orig.x + dx);
            let y = Math.round(info.orig.y + dy);
            if (Math.abs(x + el.w / 2 - current.width / 2) < 7) x = Math.round(current.width / 2 - el.w / 2);
            if (Math.abs(y + el.h / 2 - current.height / 2) < 7) y = Math.round(current.height / 2 - el.h / 2);
            return { ...el, x, y };
          }
          return { ...el, w: Math.max(20, Math.round(info.orig.w + dx)), h: Math.max(20, Math.round(info.orig.h + dy)) };
        }),
      }));
      setDirty(true);
    };
    const up = () => {
      const info = dragRef.current;
      if (info) {
        setPast((p) => [...p.slice(-39), info.snapshot]);
        setFuture([]);
        setDirty(true);
      }
      dragRef.current = null;
      setDrag(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [drag]);

  function startDrag(event: React.PointerEvent, el: DesignElement, mode: "move" | "resize") {
    if (editingId === el.id) return;
    if (mode === "move" && (event.target as HTMLElement).dataset.handle === "resize") return;
    event.stopPropagation();
    movedRef.current = false;
    setSelectedId(el.id);
    dragRef.current = { id: el.id, mode, startX: event.clientX, startY: event.clientY, orig: { ...el }, snapshot: data };
    setDrag(true);
  }

  /** Enter inline text editing on the canvas. One history step covers the whole edit. */
  function beginTextEdit(elementId: string) {
    setPast((p) => [...p.slice(-39), dataRef.current]);
    setFuture([]);
    setSelectedId(elementId);
    setEditingId(elementId);
    setDirty(true);
  }

  function addText(kind: "heading" | "body" | "caption") {
    const base: DesignElement = {
      id: uid(), type: "text", x: 90, y: 120, w: 700, h: kind === "heading" ? 240 : 120, rotation: 0, opacity: 1,
      text: kind === "heading" ? "Your headline\nlives here" : kind === "body" ? "A short line that carries the feeling of the book." : "CAPTION · YOUR NAME",
      font: kind === "heading" ? "display" : "body",
      size: kind === "heading" ? 92 : kind === "caption" ? 26 : 32,
      weight: kind === "caption" ? 700 : 500,
      color: "#3B2A1D",
      align: "left",
      lineHeight: 1.1,
      letterSpacing: kind === "caption" ? 3 : -1,
    };
    addElement(base);
  }

  function addShape(shape: "rect" | "ellipse" | "line") {
    addElement({ id: uid(), type: "shape", shape, x: 90, y: 90, w: shape === "line" ? 320 : 260, h: shape === "line" ? 12 : 260, rotation: 0, opacity: 1, fill: "#A9744F", radius: shape === "rect" ? 18 : 0 });
  }

  function addFrame() {
    addElement({ id: uid(), type: "frame", x: 50, y: 50, w: data.width - 100, h: data.height - 100, rotation: 0, opacity: 1, stroke: "#B79B77", strokeWidth: 3, radius: 6 });
  }

  function addSticker(emoji: string) {
    addElement({ id: uid(), type: "sticker", emoji, x: data.width - 240, y: 120, w: 130, h: 130, rotation: 0, opacity: 1 });
  }

  function fittedImage(src: string, nw: number, nh: number): DesignElement {
    const canvas = dataRef.current;
    const maxW = canvas.width * 0.82;
    const maxH = canvas.height * 0.72;
    const ratio = Math.min(maxW / nw, maxH / nh);
    const w = Math.round(nw * ratio);
    const h = Math.round(nh * ratio);
    return {
      id: uid(), type: "image", src,
      x: Math.round((canvas.width - w) / 2), y: Math.round((canvas.height - h) / 2), w, h,
      rotation: 0, opacity: 1, fit: "cover", zoom: 1, radius: 10, shadow: true,
    };
  }

  function naturalSize(src: string): Promise<{ w: number; h: number }> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth || 440, h: img.naturalHeight || 560 });
      img.onerror = () => resolve({ w: 440, h: 560 });
      img.src = src;
    });
  }

  async function addImage(src?: string) {
    if (!src) {
      addImagePlaceholder();
      return;
    }
    const dims = await naturalSize(src);
    addElement(fittedImage(src, dims.w, dims.h));
  }

  function addImagePlaceholder() {
    addElement({ id: uid(), type: "image", x: data.width / 2 - 220, y: data.height / 2 - 280, w: 440, h: 560, rotation: 0, opacity: 1, fit: "cover", zoom: 1, radius: 10, shadow: true });
  }

  async function uploadImage(file: File | undefined) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setError("");
    setStatus("Uploading image…");
    const form = new FormData();
    form.set("file", file);
    try {
      const res = await fetch("/api/studio/assets", { method: "POST", body: form });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not upload the image.");
      const targetId = uploadTarget ?? (selected?.type === "image" ? selected.id : null);
      const target = targetId ? dataRef.current.elements.find((el) => el.id === targetId) : null;
      const dims = await naturalSize(body.url);
      if (target && target.type === "image" && target.src) {
        // Replacing a photo: keep the frame, reset the zoom.
        updateElement(target.id, { src: body.url, zoom: 1 });
        setSelectedId(target.id);
      } else if (target && target.type === "image") {
        // Empty picture frame: fill it with the real photo size and centre it.
        const fit = fittedImage(body.url, dims.w, dims.h);
        updateElement(target.id, { src: body.url, x: fit.x, y: fit.y, w: fit.w, h: fit.h, zoom: 1 });
        setSelectedId(target.id);
      } else {
        addElement(fittedImage(body.url, dims.w, dims.h));
      }
      setUploadTarget(null);
      setStatus("Image added");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload the image.");
      setStatus("");
    }
  }

  function applyTemplate(templateId: string) {
    const template = TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    commit(structuredClone(template.data));
    setSelectedId(null);
    setStatus("Template applied — undo is available");
  }

  function align(how: "left" | "center" | "right" | "top" | "middle" | "bottom") {
    if (!selected) return;
    const patch: Partial<DesignElement> = {};
    if (how === "left") patch.x = 0;
    if (how === "center") patch.x = Math.round((data.width - selected.w) / 2);
    if (how === "right") patch.x = data.width - selected.w;
    if (how === "top") patch.y = 0;
    if (how === "middle") patch.y = Math.round((data.height - selected.h) / 2);
    if (how === "bottom") patch.y = data.height - selected.h;
    updateElement(selected.id, patch);
  }

  function layer(direction: "up" | "down" | "front" | "back") {
    if (!selected) return;
    const index = data.elements.findIndex((el) => el.id === selected.id);
    if (index < 0) return;
    const elements = [...data.elements];
    const [item] = elements.splice(index, 1);
    let target = index;
    if (direction === "up") target = Math.min(elements.length, index + 1);
    if (direction === "down") target = Math.max(0, index - 1);
    if (direction === "front") target = elements.length;
    if (direction === "back") target = 0;
    elements.splice(target, 0, item);
    commit({ ...data, elements });
  }

  function duplicateElement() {
    if (!selected) return;
    const copy: DesignElement = { ...selected, id: uid(), x: selected.x + 24, y: selected.y + 24 };
    addElement(copy);
  }

  async function removeElement() {
    if (!selected) return;
    commit({ ...data, elements: data.elements.filter((el) => el.id !== selected.id) });
    setSelectedId(null);
  }

  async function duplicateDesign() {
    const res = await fetch(`/api/studio/designs/${id}/duplicate`, { method: "POST" });
    const body = await res.json();
    if (res.ok) router.push(`/dashboard/studio/${body.id}`);
    else setError(body.error || "Could not duplicate the design.");
  }

  async function runExport(format: "png" | "jpg" | "pdf" | "canva") {
    if (exporting) return;
    setExporting(format);
    setError("");
    try {
      if (dirty) {
        const saved = await save();
        if (!saved) return;
      }
      if (format === "canva") {
        await exportDesign(data, "png", title);
        window.open("https://www.canva.com/", "_blank", "noopener,noreferrer");
        setStatus("PNG downloaded. Canva opened in a new tab.");
      } else {
        await exportDesign(data, format, title);
        setStatus(`${format.toUpperCase()} downloaded`);
      }
      setExportOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export the design.");
    } finally {
      setExporting("");
    }
  }

  const backgroundCss =
    data.background.type === "gradient"
      ? `linear-gradient(${data.background.angle}deg, ${data.background.from}, ${data.background.to})`
      : data.background.color;

  return (
    <div className="studio-page stack" style={{ gap: 12 }}>
      <div className="studio-shell">
        <div className="studio-topbar spread wrap" style={{ gap: 12 }}>
        <div className="row" style={{ gap: 10, minWidth: 0 }}>
          <Link href="/dashboard/studio" className="icon-btn" aria-label="Back to studio"><Icon name="arrow" size={16} style={{ transform: "rotate(180deg)" }} /></Link>
          <div style={{ minWidth: 0 }}>
            <input
              className="serif"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
              maxLength={100}
              aria-label="Design name"
              style={{ border: 0, background: "transparent", fontSize: 24, width: "min(420px, 55vw)", padding: 0 }}
            />
            <div className="tiny muted">{status || (dirty ? "Unsaved changes" : "All changes saved")} · {data.width}×{data.height}</div>
          </div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <button className="icon-btn" onClick={undo} disabled={!past.length} aria-label="Undo"><Icon name="undo" size={16} /></button>
          <button className="icon-btn" onClick={redo} disabled={!future.length} aria-label="Redo"><Icon name="redo" size={16} /></button>
          <button className="btn btn-ghost btn-sm" onClick={() => setPreview(true)}><Icon name="eye" size={14} /> Preview</button>
          <button className="btn btn-ghost btn-sm" onClick={() => void duplicateDesign()}><Icon name="duplicate" size={14} /> Duplicate</button>
          <button className="btn btn-sm" onClick={() => void save()} disabled={saving || !dirty}>{saving ? "Saving…" : "Save"}</button>
          <div style={{ position: "relative" }}>
            <button className="btn btn-sm btn-clay" onClick={() => setExportOpen((v) => !v)} disabled={Boolean(exporting)}>
              <Icon name="download" size={14} /> {exporting ? "Exporting…" : "Export"}
            </button>
            {exportOpen && (
              <div className="card" style={{ position: "absolute", right: 0, top: 42, zIndex: 40, padding: 8, width: 240 }}>
                {(["png", "jpg", "pdf"] as const).map((format) => (
                  <button key={format} className="rail-link" style={{ width: "100%", border: 0 }} onClick={() => void runExport(format)}>
                    <Icon name="download" size={14} /> {format.toUpperCase()} {format === "pdf" ? "(print ready)" : "(social ready)"}
                  </button>
                ))}
                <div style={{ height: 1, background: "var(--line)", margin: "6px 0" }} />
                <button className="rail-link" style={{ width: "100%", border: 0 }} onClick={() => void runExport("canva")}>
                  <Icon name="arrow" size={14} /> Export PNG & open Canva
                </button>
                <p className="tiny muted" style={{ padding: "4px 10px 2px", lineHeight: 1.5 }}>
                  This downloads your image and opens Canva in a new tab, where you can add it yourself.
                </p>
              </div>
            )}
          </div>
        </div>
        {error && <div className="notice notice-bad" style={{ flexBasis: "100%" }}>{error}</div>}
        </div>

        <aside className="studio-left">
          <div className="spread" style={{ marginBottom: 8 }}>
            <span className="eyebrow">Add</span>
            <button className="icon-btn only-mobile" onClick={() => setAssetsOpen((v) => !v)} aria-label="Toggle tools"><Icon name="menu" size={13} /></button>
          </div>
          {assetsOpen && (
            <>
              <div className="grid" style={{ gridTemplateColumns: "repeat(3,1fr)", gap: 6, marginBottom: 14 }}>
                <button className="studio-tool" onClick={() => addText("heading")}><Icon name="text" size={16} /> Heading</button>
                <button className="studio-tool" onClick={() => addText("body")}><Icon name="text" size={13} /> Text</button>
                <button className="studio-tool" onClick={() => addShape("rect")}><Icon name="shapes" size={16} /> Shape</button>
                <button className="studio-tool" onClick={() => addFrame()}><Icon name="studio" size={16} /> Frame</button>
                <button className="studio-tool" onClick={() => { setUploadTarget(null); fileRef.current?.click(); }}><Icon name="image" size={16} /> Image</button>
                <button className="studio-tool" onClick={() => addShape("line")}><Icon name="pen" size={16} /> Line</button>
              </div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => { void uploadImage(e.target.files?.[0]); e.target.value = ""; }} />

              <div className="eyebrow" style={{ margin: "12px 0 6px" }}>Photos</div>
              <div className="grid" style={{ gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>
                {STUDIO_ASSETS.map((asset) => (
                  <button key={asset.src} className="studio-thumb" title={asset.label} onClick={() => void addImage(asset.src)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset.src} alt={asset.label} style={{ width: "100%", aspectRatio: "1", objectFit: "cover" }} />
                  </button>
                ))}
              </div>

              <div className="eyebrow" style={{ margin: "14px 0 6px" }}>Stickers</div>
              <div className="row wrap" style={{ gap: 4 }}>
                {STICKERS.map((emoji) => (
                  <button key={emoji} onClick={() => addSticker(emoji)} style={{ border: "1px solid var(--line)", background: "#fffdf8", borderRadius: 8, width: 32, height: 32, fontSize: 17 }} aria-label={`Add ${emoji}`}>
                    {emoji}
                  </button>
                ))}
              </div>

              <div className="eyebrow" style={{ margin: "16px 0 6px" }}>Templates</div>
              <div className="grid" style={{ gridTemplateColumns: "repeat(2,1fr)", gap: 6 }}>
                {TEMPLATES.map((template) => (
                  <button key={template.id} className="studio-thumb" onClick={() => applyTemplate(template.id)} title={template.name} style={{ textAlign: "left" }}>
                    <div className="mini" style={{ background: template.data.background.type === "gradient" ? `linear-gradient(${template.data.background.angle}deg, ${template.data.background.from}, ${template.data.background.to})` : template.data.background.color }}>
                      <div style={{ position: "absolute", inset: 0, ...textureCss(template.data.texture) }} />
                      {template.data.elements.filter((el) => el.type === "text").slice(0, 2).map((el) => (
                        <div key={el.id} style={{ position: "absolute", left: `${(el.x / template.data.width) * 100}%`, top: `${(el.y / template.data.height) * 100}%`, width: `${(el.w / template.data.width) * 100}%`, fontFamily: el.font === "body" ? "var(--font-body)" : "var(--font-display)", fontSize: Math.max(4, (el.size ?? 40) * 0.055), color: el.color, lineHeight: 1.05, overflow: "hidden", maxHeight: "50%" }}>
                          {el.text}
                        </div>
                      ))}
                    </div>
                    <div style={{ fontSize: 9.5, padding: "4px 5px", lineHeight: 1.2, color: "var(--ink-soft)" }}>{template.name}</div>
                  </button>
                ))}
              </div>
            </>
          )}
        </aside>

        <div className="studio-canvas-area" ref={stageRef} onClick={() => { setSelectedId(null); setEditingId(null); setRightOpen(false); }}>
          <div
            className="canvas-frame"
            style={{ width: data.width * viewScale, height: data.height * viewScale }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ width: data.width, height: data.height, transform: `scale(${viewScale})`, transformOrigin: "top left", background: backgroundCss, position: "relative" }}>
              <div style={{ position: "absolute", inset: 0, ...textureCss(data.texture), pointerEvents: "none" }} />
              {data.elements.map((el) => (
                <div
                  key={el.id}
                  className={`design-el ${selectedId === el.id ? "selected" : ""} ${el.type === "image" && !el.src ? "is-placeholder" : ""}`}
                  style={elementStyle(el)}
                  onPointerDown={(event) => startDrag(event, el, "move")}
                  onDoubleClick={(event) => {
                    if (el.type === "text") {
                      event.stopPropagation();
                      beginTextEdit(el.id);
                    }
                  }}
                  onClick={(event) => {
                    // One tap on an empty picture frame opens the photo picker.
                    if (el.type === "image" && !el.src && !movedRef.current) {
                      event.stopPropagation();
                      setSelectedId(el.id);
                      setUploadTarget(el.id);
                      fileRef.current?.click();
                    }
                  }}
                >
                  {editingId === el.id && el.type === "text" ? (
                    <textarea
                      className="canvas-text-edit"
                      autoFocus
                      value={el.text ?? ""}
                      maxLength={500}
                      onPointerDown={(event) => event.stopPropagation()}
                      onFocus={(event) => event.currentTarget.select()}
                      onChange={(event) => updateElement(el.id, { text: event.target.value }, false)}
                      onBlur={() => setEditingId(null)}
                      style={{
                        fontFamily: el.font === "body" ? "var(--font-body)" : "var(--font-display)",
                        fontSize: el.size, fontWeight: el.weight ?? 500, color: el.color,
                        textAlign: el.align, lineHeight: el.lineHeight, letterSpacing: el.letterSpacing,
                      }}
                    />
                  ) : (
                    <ElementBody el={el} />
                  )}
                  {selectedId === el.id && editingId !== el.id && (
                    <div
                      data-handle="resize"
                      className="handle"
                      onPointerDown={(event) => startDrag(event, el, "resize")}
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
          {selected && editingId !== selected.id && (
            <div className="el-quickbar" role="toolbar" aria-label="Selected element actions" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
              <span className="el-quickbar-label">
                {selected.type === "image" ? (selected.src ? "Image" : "Picture frame") : selected.type === "text" ? "Text" : selected.type === "shape" ? "Shape" : selected.type === "frame" ? "Frame" : "Sticker"}
              </span>
              {selected.type === "image" && (
                <button type="button" className="el-quickbtn" onClick={() => { setUploadTarget(selected.id); fileRef.current?.click(); }}>
                  <Icon name="upload" size={13} /> {selected.src ? "Replace" : "Add image"}
                </button>
              )}
              <button type="button" className="el-quickbtn" onClick={duplicateElement}><Icon name="duplicate" size={13} /> Duplicate</button>
              <button type="button" className="el-quickbtn el-quickbtn--danger" onClick={() => void removeElement()} aria-label={`Delete ${selected.type}`}>
                <Icon name="trash" size={13} /> Delete
              </button>
            </div>
          )}
          <div className="zoom-bar" onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label="Zoom out canvas" onClick={() => setZoom((z) => Math.max(0.4, Math.round((z - 0.15) * 100) / 100))} disabled={zoom <= 0.4}>−</button>
            <span aria-live="polite">{Math.round(viewScale * 100)}%</span>
            <button type="button" aria-label="Zoom in canvas" onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.15) * 100) / 100))} disabled={zoom >= 3}>+</button>
            {zoom !== 1 && <button type="button" aria-label="Fit canvas to screen" onClick={() => setZoom(1)} style={{ width: "auto", padding: "0 8px", fontSize: 11 }}>Fit</button>}
          </div>
          <div className="tag hide-mobile" style={{ position: "absolute", bottom: 12, left: 12 }}>
            Drag to move · the dot resizes · double-click text to edit it right here
          </div>
          <button className="only-mobile btn btn-sm" style={{ position: "absolute", right: 10, bottom: 56, zIndex: 6 }} onClick={() => setRightOpen(true)}>
            <Icon name="settings" size={14} /> Edit
          </button>
        </div>

        <aside className={`studio-right ${rightOpen ? "open" : ""}`}>
          <div className="spread" style={{ marginBottom: 8 }}>
            <span className="eyebrow">{selected ? "Element" : "Canvas"}</span>
            <button className="icon-btn only-mobile" onClick={() => setRightOpen(false)} aria-label="Close panel"><Icon name="close" size={13} /></button>
          </div>

          {selected ? (
            <div className="stack" style={{ gap: 12 }}>
              <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
                <button className="icon-btn" title="Bring forward" onClick={() => layer("up")} style={{ width: 31, height: 31 }}><Icon name="arrowUp" size={13} /></button>
                <button className="icon-btn" title="Send backward" onClick={() => layer("down")} style={{ width: 31, height: 31 }}><Icon name="arrow" size={13} style={{ transform: "rotate(90deg)" }} /></button>
                <button className="icon-btn" title="Duplicate" onClick={duplicateElement} style={{ width: 31, height: 31 }}><Icon name="duplicate" size={13} /></button>
                <button className="icon-btn" title="Delete" onClick={() => void removeElement()} style={{ width: 31, height: 31 }}><Icon name="trash" size={13} /></button>
              </div>
              <button type="button" className="btn btn-ghost btn-sm el-delete-wide" onClick={() => void removeElement()}>
                <Icon name="trash" size={14} /> Delete {selected.type === "image" ? "image" : selected.type === "frame" ? "frame" : selected.type === "shape" ? "shape" : selected.type === "text" ? "text" : "sticker"}
              </button>

              <div className="eyebrow">Align</div>
              <div className="row wrap" style={{ gap: 4 }}>
                {(["left", "center", "right", "top", "middle", "bottom"] as const).map((how) => (
                  <button key={how} className="tag tag-plain" style={{ cursor: "pointer", fontSize: 10.5 }} onClick={() => align(how)}>{how}</button>
                ))}
              </div>

              <div className="eyebrow">Position & size</div>
              <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {(["x", "y", "w", "h"] as const).map((key) => (
                  <label key={key} className="field" style={{ gap: 3 }}>
                    <span className="tiny muted" style={{ textTransform: "uppercase" }}>{key}</span>
                    <input className="input" type="number" value={Math.round(selected[key])} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { [key]: Number(e.target.value) })} />
                  </label>
                ))}
                <label className="field" style={{ gap: 3 }}>
                  <span className="tiny muted">ROTATION</span>
                  <input className="input" type="number" value={selected.rotation} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { rotation: Number(e.target.value) })} />
                </label>
                <label className="field" style={{ gap: 3 }}>
                  <span className="tiny muted">OPACITY</span>
                  <input className="input" type="number" min={0} max={1} step={0.05} value={selected.opacity} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { opacity: Number(e.target.value) })} />
                </label>
              </div>

              {selected.type === "text" && (
                <>
                  <div className="eyebrow">Text</div>
                  <button className="btn btn-ghost btn-sm" onClick={() => beginTextEdit(selected.id)}><Icon name="edit" size={14} /> Edit on the canvas</button>
                  <textarea className="textarea" rows={4} value={selected.text ?? ""} style={{ fontSize: 13 }} onChange={(e) => updateElement(selected.id, { text: e.target.value })} maxLength={500} />
                  <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    <label className="field" style={{ gap: 3 }}>
                      <span className="tiny muted">FONT</span>
                      <select className="select" value={selected.font} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { font: e.target.value as "display" | "body" })}>
                        <option value="display">Fraunces (serif)</option>
                        <option value="body">Inter (sans)</option>
                      </select>
                    </label>
                    <label className="field" style={{ gap: 3 }}>
                      <span className="tiny muted">SIZE</span>
                      <input className="input" type="number" min={6} max={400} value={selected.size ?? 64} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { size: Number(e.target.value) })} />
                    </label>
                    <label className="field" style={{ gap: 3 }}>
                      <span className="tiny muted">WEIGHT</span>
                      <select className="select" value={selected.weight ?? 500} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { weight: Number(e.target.value) })}>
                        {[300, 400, 500, 600, 700].map((w) => <option key={w} value={w}>{w}</option>)}
                      </select>
                    </label>
                    <label className="field" style={{ gap: 3 }}>
                      <span className="tiny muted">COLOUR</span>
                      <input type="color" value={selected.color ?? "#3B2A1D"} onChange={(e) => updateElement(selected.id, { color: e.target.value })} style={{ width: "100%", height: 33, border: "1px solid var(--line)", borderRadius: 8, background: "#fff" }} />
                    </label>
                    <label className="field" style={{ gap: 3 }}>
                      <span className="tiny muted">TRACKING</span>
                      <input className="input" type="number" step={0.5} value={selected.letterSpacing ?? 0} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { letterSpacing: Number(e.target.value) })} />
                    </label>
                    <label className="field" style={{ gap: 3 }}>
                      <span className="tiny muted">LINE HEIGHT</span>
                      <input className="input" type="number" step={0.05} min={0.7} max={2.4} value={selected.lineHeight ?? 1.1} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { lineHeight: Number(e.target.value) })} />
                    </label>
                  </div>
                  <div className="pill-tabs">
                    {(["left", "center", "right"] as const).map((a) => (
                      <button key={a} className={selected.align === a ? "active" : ""} onClick={() => updateElement(selected.id, { align: a })}>{a}</button>
                    ))}
                  </div>
                </>
              )}

              {(selected.type === "image") && (
                <>
                  <div className="eyebrow">Image</div>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setUploadTarget(selected.id); fileRef.current?.click(); }}><Icon name="upload" size={14} /> {selected.src ? "Replace image" : "Upload image"}</button>
                  {selected.src && (
                    <>
                      <div className="eyebrow">Zoom in and out</div>
                      <div className="studio-img-zoom">
                        <button type="button" aria-label="Zoom image out" onClick={() => updateElement(selected.id, { zoom: Math.max(0.2, Math.round(((selected.zoom ?? 1) - 0.1) * 100) / 100) })}>−</button>
                        <input type="range" min={0.2} max={3} step={0.05} value={selected.zoom ?? 1} aria-label="Image zoom" onChange={(e) => updateElement(selected.id, { zoom: Number(e.target.value) })} />
                        <button type="button" aria-label="Zoom image in" onClick={() => updateElement(selected.id, { zoom: Math.min(3, Math.round(((selected.zoom ?? 1) + 0.1) * 100) / 100) })}>+</button>
                        <span className="tiny muted" style={{ width: 40, textAlign: "right" }}>{Math.round((selected.zoom ?? 1) * 100)}%</span>
                      </div>
                    </>
                  )}
                  <div className="row" style={{ gap: 5 }}>
                    {(["cover", "contain"] as const).map((fit) => (
                      <button key={fit} className={`tag ${selected.fit === fit ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => updateElement(selected.id, { fit })}>{fit}</button>
                    ))}
                  </div>
                  <label className="field" style={{ gap: 3 }}>
                    <span className="tiny muted">CORNER RADIUS</span>
                    <input className="input" type="number" min={0} max={400} value={selected.radius ?? 0} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { radius: Number(e.target.value) })} />
                  </label>
                  <label className="row small" style={{ gap: 7 }}>
                    <input type="checkbox" checked={Boolean(selected.shadow)} onChange={(e) => updateElement(selected.id, { shadow: e.target.checked })} /> Soft shadow
                  </label>
                </>
              )}

              {selected.type === "shape" && (
                <>
                  <div className="eyebrow">Shape</div>
                  <div className="row" style={{ gap: 5, flexWrap: "wrap" }}>
                    {(["rect", "ellipse", "line"] as const).map((shape) => (
                      <button key={shape} className={`tag ${selected.shape === shape ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => updateElement(selected.id, { shape })}>{shape}</button>
                    ))}
                  </div>
                  <label className="field" style={{ gap: 3 }}>
                    <span className="tiny muted">FILL</span>
                    <input type="color" value={selected.fill ?? "#A9744F"} onChange={(e) => updateElement(selected.id, { fill: e.target.value })} style={{ width: "100%", height: 33, border: "1px solid var(--line)", borderRadius: 8 }} />
                  </label>
                  <label className="field" style={{ gap: 3 }}>
                    <span className="tiny muted">BORDER WIDTH</span>
                    <input className="input" type="number" min={0} max={40} value={selected.strokeWidth ?? 0} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { strokeWidth: Number(e.target.value) })} />
                  </label>
                  <label className="field" style={{ gap: 3 }}>
                    <span className="tiny muted">CORNER RADIUS</span>
                    <input className="input" type="number" min={0} max={500} value={selected.radius ?? 0} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { radius: Number(e.target.value) })} />
                  </label>
                </>
              )}

              {selected.type === "sticker" && (
                <>
                  <div className="eyebrow">Sticker</div>
                  <div className="row wrap" style={{ gap: 4 }}>
                    {STICKERS.map((emoji) => (
                      <button key={emoji} onClick={() => updateElement(selected.id, { emoji })} style={{ border: "1px solid var(--line)", background: "#fffdf8", borderRadius: 8, width: 30, height: 30, fontSize: 16 }}>{emoji}</button>
                    ))}
                  </div>
                </>
              )}

              {selected.type === "frame" && (
                <>
                  <div className="eyebrow">Frame</div>
                  <label className="field" style={{ gap: 3 }}>
                    <span className="tiny muted">LINE COLOUR</span>
                    <input type="color" value={selected.stroke ?? "#3B2A1D"} onChange={(e) => updateElement(selected.id, { stroke: e.target.value })} style={{ width: "100%", height: 33, border: "1px solid var(--line)", borderRadius: 8 }} />
                  </label>
                  <label className="field" style={{ gap: 3 }}>
                    <span className="tiny muted">THICKNESS</span>
                    <input className="input" type="number" min={1} max={30} value={selected.strokeWidth ?? 3} style={{ padding: "6px 8px", fontSize: 12.5 }} onChange={(e) => updateElement(selected.id, { strokeWidth: Number(e.target.value) })} />
                  </label>
                </>
              )}
            </div>
          ) : (
            <div className="stack" style={{ gap: 12 }}>
              <div className="eyebrow">Background</div>
              <div className="pill-tabs">
                <button className={data.background.type === "color" ? "active" : ""} onClick={() => commit({ ...data, background: { ...data.background, type: "color" } })}>Solid</button>
                <button className={data.background.type === "gradient" ? "active" : ""} onClick={() => commit({ ...data, background: { ...data.background, type: "gradient" } })}>Gradient</button>
              </div>
              <div className="grid grid-cols-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {(data.background.type === "gradient" ? (["from", "to"] as const) : (["color"] as const)).map((key) => (
                  <label key={key} className="field" style={{ gap: 3 }}>
                    <span className="tiny muted" style={{ textTransform: "uppercase" }}>{key}</span>
                    <input type="color" value={data.background[key]} onChange={(e) => commit({ ...data, background: { ...data.background, [key]: e.target.value } })} style={{ width: "100%", height: 34, border: "1px solid var(--line)", borderRadius: 8 }} />
                  </label>
                ))}
              </div>
              {data.background.type === "gradient" && (
                <label className="field" style={{ gap: 3 }}>
                  <span className="tiny muted">ANGLE · {data.background.angle}°</span>
                  <input type="range" min={0} max={360} value={data.background.angle} onChange={(e) => commit({ ...data, background: { ...data.background, angle: Number(e.target.value) } })} />
                </label>
              )}
              <div className="field">
                <span className="label">Texture</span>
                <div className="pill-tabs">
                  {(["none", "paper", "grain", "linen"] as const).map((texture) => (
                    <button key={texture} className={data.texture === texture ? "active" : ""} onClick={() => commit({ ...data, texture })}>{texture}</button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="label">Canvas size</span>
                <div className="row wrap" style={{ gap: 5 }}>
                  {[{ label: "Square 1080", h: 1080 }, { label: "Portrait 1350", h: 1350 }, { label: "Story 1920", h: 1920 }].map((size) => (
                    <button key={size.h} className={`tag ${data.height === size.h ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => commit({ ...data, height: size.h })}>{size.label}</button>
                  ))}
                </div>
              </div>
              <hr className="hr" />
              <p className="tiny muted" style={{ lineHeight: 1.6 }}>
                Click an element on the canvas to move, resize and style it. Arrow keys nudge. Delete removes. Ctrl/⌘+Z undoes.
              </p>
              <div className="soft" style={{ padding: 10 }}>
                <b className="tiny">Canva</b>
                <p className="tiny muted" style={{ marginTop: 3 }}>BookVerse does not connect to Canva. Use the Export menu to download a PNG, then open Canva yourself.</p>
              </div>
            </div>
          )}
        </aside>
      </div>

      {preview && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(30,20,13,0.82)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 14, padding: 20 }}
          onClick={() => setPreview(false)}
          role="dialog"
          aria-label="Design preview"
        >
          <div style={{ width: "min(90vw, 720px)", maxHeight: "82vh", overflow: "auto", borderRadius: 8, boxShadow: "0 40px 100px rgba(0,0,0,0.4)" }} onClick={(e) => e.stopPropagation()}>
            <PreviewSurface data={data} />
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-paper btn-sm" onClick={() => void runExport("png")}>Export PNG</button>
            <button className="btn btn-ghost btn-sm" style={{ color: "#f6ead7", borderColor: "rgba(255,255,255,0.3)" }} onClick={() => setPreview(false)}>Close preview</button>
          </div>
        </div>
      )}
    </div>
  );
}
