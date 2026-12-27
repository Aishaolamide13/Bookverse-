import { query } from "@/lib/db";
import { guard, handleError, json, ApiError, readJson } from "@/lib/http";
import type { DesignData } from "@/lib/studio";

const ALLOWED_TYPES = new Set(["text", "image", "shape", "sticker", "frame"]);

function validateDesign(data: unknown): DesignData {
  if (!data || typeof data !== "object") throw new ApiError("The design data is not valid.");
  const d = data as DesignData;
  if (![1080].includes(Number(d.width)) || !Number.isFinite(Number(d.height)) || Number(d.height) < 500 || Number(d.height) > 1920) {
    throw new ApiError("Unsupported canvas size.");
  }
  if (!Array.isArray(d.elements) || d.elements.length > 120) throw new ApiError("Too many elements.");
  const elements = d.elements.map((el) => {
    if (!el || !ALLOWED_TYPES.has(el.type)) throw new ApiError("Unknown element type.");
    const numeric = (value: unknown, max: number) => {
      const n = Number(value);
      return Number.isFinite(n) ? Math.max(-4000, Math.min(max, n)) : 0;
    };
    return {
      ...el,
      id: String(el.id ?? "").slice(0, 60) || `el_${Math.random().toString(36).slice(2)}`,
      x: numeric(el.x, 3000),
      y: numeric(el.y, 3000),
      w: Math.max(8, numeric(el.w, 3000)),
      h: Math.max(8, numeric(el.h, 3000)),
      rotation: numeric(el.rotation, 360),
      opacity: Math.max(0, Math.min(1, Number(el.opacity ?? 1))),
      text: typeof el.text === "string" ? el.text.slice(0, 500) : undefined,
      src: typeof el.src === "string" && el.src.length < 600 ? el.src : undefined,
      emoji: typeof el.emoji === "string" ? el.emoji.slice(0, 8) : undefined,
      color: typeof el.color === "string" ? el.color.slice(0, 30) : undefined,
      fill: typeof el.fill === "string" ? el.fill.slice(0, 60) : undefined,
      stroke: typeof el.stroke === "string" ? el.stroke.slice(0, 30) : undefined,
      size: Math.max(6, Math.min(400, Number(el.size ?? 48))),
      letterSpacing: Math.max(-10, Math.min(40, Number(el.letterSpacing ?? 0))),
      lineHeight: Math.max(0.7, Math.min(2.4, Number(el.lineHeight ?? 1.1))),
      radius: Math.max(0, Math.min(600, Number(el.radius ?? 0))),
      strokeWidth: Math.max(0, Math.min(40, Number(el.strokeWidth ?? 2))),
      font: el.font === "body" ? "body" : "display",
      align: el.align === "center" ? "center" : el.align === "right" ? "right" : "left",
    };
  });
  const background = d.background && typeof d.background === "object" ? d.background : { type: "color", color: "#FAF4E8", from: "#FAF4E8", to: "#EDDCC4", angle: 90 };
  return {
    width: 1080,
    height: Number(d.height),
    background: {
      type: background.type === "gradient" ? "gradient" : "color",
      color: String(background.color ?? "#FAF4E8").slice(0, 30),
      from: String(background.from ?? "#FAF4E8").slice(0, 30),
      to: String(background.to ?? "#EDDCC4").slice(0, 30),
      angle: Math.max(0, Math.min(360, Number(background.angle ?? 90))),
    },
    texture: ["none", "paper", "grain", "linen"].includes(d.texture) ? d.texture : "paper",
    elements: elements as DesignData["elements"],
  };
}

async function own(id: string, userId: string) {
  const rows = await query<{ id: string; user_id: string; data: DesignData; title: string }>(
    "select id, user_id, data, title from designs where id = $1",
    [id],
  );
  if (!rows.length) throw new ApiError("Design not found.", 404);
  if (rows[0].user_id !== userId) throw new ApiError("This design is not yours.", 403);
  return rows[0];
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "design-save", 120, 3600);
    const { id } = await params;
    await own(id, user.id);
    const body = await readJson<{ title?: string; data?: unknown }>(req, 800_000);
    const updates: string[] = [];
    const values: unknown[] = [];
    const set = (col: string, value: unknown) => {
      values.push(value);
      updates.push(`${col} = $${values.length}`);
    };
    if (typeof body.title === "string") {
      const title = body.title.trim().slice(0, 100);
      if (!title) throw new ApiError("Give the design a name.");
      set("title", title);
    }
    if (body.data !== undefined) {
      const validated = validateDesign(body.data);
      set("data", JSON.stringify(validated));
    }
    if (!updates.length) throw new ApiError("Nothing to save.");
    values.push(id);
    await query(`update designs set ${updates.join(", ")}, updated_at = now() where id = $${values.length}`, values);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "design-delete", 40, 3600);
    const { id } = await params;
    await own(id, user.id);
    await query("delete from designs where id = $1", [id]);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
