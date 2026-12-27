import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, readJson } from "@/lib/http";
import { emptyDesign, TEMPLATES } from "@/lib/studio";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "design-create", 40, 3600);
    const body = await readJson<{ templateId?: string; title?: string }>(req);
    const template = TEMPLATES.find((t) => t.id === body.templateId);
    const data = template ? structuredClone(template.data) : emptyDesign();
    const title = (body.title || template?.name || "Untitled design").toString().slice(0, 100);
    const id = newId();
    await query("insert into designs (id, user_id, title, template, data) values ($1,$2,$3,$4,$5)", [
      id,
      user.id,
      title,
      template?.id ?? "blank",
      JSON.stringify(data),
    ]);
    return json({ ok: true, id }, 201);
  } catch (error) {
    return handleError(error);
  }
}
