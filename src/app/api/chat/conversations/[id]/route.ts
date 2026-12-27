import { query } from "@/lib/db";
import { handleError, json, ApiError, readJson, assertSameOrigin } from "@/lib/http";
import { requireUser } from "@/lib/auth";

async function own(id: string, userId: string) {
  const rows = await query<{ id: string; title: string; user_id: string }>(
    "select id, title, user_id from ai_conversations where id = $1",
    [id],
  );
  if (!rows.length) throw new ApiError("Conversation not found.", 404);
  if (rows[0].user_id !== userId) throw new ApiError("This conversation belongs to another account.", 403);
  return rows[0];
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const conversation = await own(id, user.id);
    const url = new URL(req.url);
    const before = url.searchParams.get("before");
    const limit = Math.min(60, Math.max(10, Number(url.searchParams.get("limit")) || 40));
    const rows = await query<{ id: string; role: "user" | "assistant"; content: string; created_at: string }>(
      before
        ? "select id, role, content, created_at from ai_messages where conversation_id = $1 and created_at < $2 order by created_at desc limit $3"
        : "select id, role, content, created_at from ai_messages where conversation_id = $1 order by created_at desc limit $2",
      before ? [id, before, limit + 1] : [id, limit + 1],
    );
    const hasMore = rows.length > limit;
    const messages = rows.slice(0, limit).reverse();
    return json({ ok: true, conversation, messages, hasMore });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    await own(id, user.id);
    const body = await readJson<{ title?: string }>(req);
    const title = (body.title || "").toString().trim().slice(0, 80);
    if (!title) throw new ApiError("Give the conversation a name.");
    await query("update ai_conversations set title = $1, updated_at = now() where id = $2", [title, id]);
    return json({ ok: true, title });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    await own(id, user.id);
    await query("delete from ai_conversations where id = $1", [id]);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
