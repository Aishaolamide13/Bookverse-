import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "design-duplicate", 30, 3600);
    const { id } = await params;
    const rows = await query<{ user_id: string; title: string; template: string; data: unknown }>(
      "select user_id, title, template, data from designs where id = $1",
      [id],
    );
    const design = rows[0];
    if (!design) throw new ApiError("Design not found.", 404);
    if (design.user_id !== user.id) throw new ApiError("This design is not yours.", 403);
    const copyId = newId();
    const title = `${design.title.slice(0, 90)} copy`;
    await query("insert into designs (id, user_id, title, template, data) values ($1,$2,$3,$4,$5)", [
      copyId,
      user.id,
      title,
      design.template,
      JSON.stringify(design.data),
    ]);
    return json({ ok: true, id: copyId }, 201);
  } catch (error) {
    return handleError(error);
  }
}
