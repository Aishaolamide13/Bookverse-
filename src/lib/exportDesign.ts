import type { DesignData, DesignElement } from "./studio";

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const n = Number.parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(0,0,0,${alpha})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function gradient(ctx: CanvasRenderingContext2D, data: DesignData) {
  const angle = ((data.background.angle - 90) * Math.PI) / 180;
  const cx = data.width / 2;
  const cy = data.height / 2;
  const len = Math.abs(data.width * Math.cos(angle)) + Math.abs(data.height * Math.sin(angle));
  const x1 = cx - (Math.cos(angle) * len) / 2;
  const y1 = cy - (Math.sin(angle) * len) / 2;
  const x2 = cx + (Math.cos(angle) * len) / 2;
  const y2 = cy + (Math.sin(angle) * len) / 2;
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, data.background.from);
  g.addColorStop(1, data.background.to);
  return g;
}

function drawTexture(ctx: CanvasRenderingContext2D, data: DesignData) {
  if (data.texture === "none") return;
  if (data.texture === "paper") {
    ctx.fillStyle = "rgba(90,60,35,0.035)";
    for (let y = 0; y < data.height; y += 22) {
      for (let x = (y % 44) / 2; x < data.width; x += 22) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  } else if (data.texture === "linen") {
    ctx.strokeStyle = "rgba(90,60,35,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < data.width; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, data.height);
      ctx.stroke();
    }
    for (let y = 0; y < data.height; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(data.width, y);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 9000; i++) {
      ctx.fillRect((i * 97) % data.width, (i * 173) % data.height, 1.4, 1.4);
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load image ${src}`));
    image.src = src;
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const raw of text.split("\n")) {
    if (!raw.trim()) {
      out.push("");
      continue;
    }
    const words = raw.split(/\s+/);
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        out.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

async function drawElement(ctx: CanvasRenderingContext2D, el: DesignElement) {
  ctx.save();
  ctx.globalAlpha = el.opacity ?? 1;
  ctx.translate(el.x + el.w / 2, el.y + el.h / 2);
  if (el.rotation) ctx.rotate((el.rotation * Math.PI) / 180);
  ctx.translate(-el.w / 2, -el.h / 2);

  if (el.shadow) {
    ctx.shadowColor = "rgba(30,20,12,0.28)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 14;
  }

  if (el.type === "text") {
    const family = el.font === "body" ? "Inter, ui-sans-serif, system-ui" : "Fraunces, Georgia, serif";
    const weight = el.weight ?? 500;
    const size = el.size ?? 64;
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = el.color ?? "#3B2A1D";
    ctx.textBaseline = "top";
    try {
      (ctx as unknown as { letterSpacing: string }).letterSpacing = `${el.letterSpacing ?? 0}px`;
    } catch {
      // Older browsers ignore letterSpacing.
    }
    const lines = wrapLines(ctx, el.text ?? "", Math.max(20, el.w));
    const lineHeight = (el.lineHeight ?? 1.1) * size;
    ctx.textAlign = el.align === "center" ? "center" : el.align === "right" ? "right" : "left";
    const x = el.align === "center" ? el.w / 2 : el.align === "right" ? el.w : 0;
    lines.forEach((line, i) => ctx.fillText(line, x, i * lineHeight));
  } else if (el.type === "image") {
    if (el.src) {
      try {
        const image = await loadImage(el.src);
        ctx.save();
        if (el.radius) {
          const r = Math.min(el.radius, el.w / 2, el.h / 2);
          ctx.beginPath();
          ctx.moveTo(r, 0);
          ctx.arcTo(el.w, 0, el.w, el.h, r);
          ctx.arcTo(el.w, el.h, 0, el.h, r);
          ctx.arcTo(0, el.h, 0, 0, r);
          ctx.arcTo(0, 0, el.w, 0, r);
          ctx.closePath();
          ctx.clip();
        }
        const ratio = el.fit === "contain" ? Math.min(el.w / image.width, el.h / image.height) : Math.max(el.w / image.width, el.h / image.height);
        const dw = image.width * ratio;
        const dh = image.height * ratio;
        ctx.drawImage(image, (el.w - dw) / 2, (el.h - dh) / 2, dw, dh);
        ctx.restore();
      } catch {
        ctx.fillStyle = "#e9dcc9";
        ctx.fillRect(0, 0, el.w, el.h);
      }
    } else {
      ctx.fillStyle = "#e9dcc9";
      ctx.fillRect(0, 0, el.w, el.h);
      ctx.fillStyle = "#8a7866";
      ctx.font = "400 22px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Add an image", el.w / 2, el.h / 2);
    }
  } else if (el.type === "shape") {
    ctx.fillStyle = el.fill ?? "#3B2A1D";
    ctx.strokeStyle = el.stroke ?? el.fill ?? "#3B2A1D";
    ctx.lineWidth = el.strokeWidth ?? 0;
    if (el.shape === "ellipse") {
      ctx.beginPath();
      ctx.ellipse(el.w / 2, el.h / 2, el.w / 2, el.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (el.strokeWidth) ctx.stroke();
    } else if (el.shape === "line") {
      ctx.beginPath();
      ctx.moveTo(0, el.h / 2);
      ctx.lineTo(el.w, el.h / 2);
      ctx.lineWidth = Math.max(1, el.strokeWidth ?? 3);
      ctx.strokeStyle = el.fill ?? "#3B2A1D";
      ctx.stroke();
    } else {
      const r = Math.min(el.radius ?? 0, el.w / 2, el.h / 2);
      ctx.beginPath();
      ctx.roundRect(0, 0, el.w, el.h, r);
      ctx.fill();
      if (el.strokeWidth) ctx.stroke();
    }
  } else if (el.type === "sticker") {
    const size = Math.min(el.w, el.h) * 0.92;
    ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(el.emoji ?? "✨", el.w / 2, el.h / 2);
  } else if (el.type === "frame") {
    ctx.strokeStyle = el.stroke ?? "#3B2A1D";
    ctx.lineWidth = el.strokeWidth ?? 3;
    const r = Math.min(el.radius ?? 0, el.w / 2, el.h / 2);
    ctx.beginPath();
    ctx.roundRect(ctx.lineWidth / 2, ctx.lineWidth / 2, el.w - ctx.lineWidth, el.h - ctx.lineWidth, r);
    ctx.stroke();
  }
  ctx.restore();
}

export async function renderDesignToCanvas(data: DesignData): Promise<HTMLCanvasElement> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }
  const canvas = document.createElement("canvas");
  const scale = 2;
  canvas.width = data.width * scale;
  canvas.height = data.height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  ctx.scale(scale, scale);

  if (data.background.type === "gradient") {
    ctx.fillStyle = gradient(ctx, data);
  } else {
    ctx.fillStyle = data.background.color;
  }
  ctx.fillRect(0, 0, data.width, data.height);
  drawTexture(ctx, data);

  for (const el of data.elements) {
    await drawElement(ctx, el);
  }
  return canvas;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportDesign(data: DesignData, format: "png" | "jpg" | "pdf", name: string) {
  const canvas = await renderDesignToCanvas(data);
  const safe = name.replace(/[^a-z0-9-_ ]/gi, "").trim() || "bookverse-design";
  if (format === "png" || format === "jpg") {
    const mime = format === "png" ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.92));
    if (!blob) throw new Error("The browser could not create the image.");
    download(blob, `${safe}.${format === "jpg" ? "jpg" : "png"}`);
    return;
  }
  const { jsPDF } = await import("jspdf");
  const orientation = data.height >= data.width ? "portrait" : "landscape";
  const pdf = new jsPDF({ orientation, unit: "px", format: [data.width, data.height], hotfixes: ["px_scaling"] });
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, data.width, data.height);
  pdf.save(`${safe}.pdf`);
}

export async function exportDesignBlob(data: DesignData): Promise<Blob> {
  const canvas = await renderDesignToCanvas(data);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The browser could not create the image.");
  return blob;
}
