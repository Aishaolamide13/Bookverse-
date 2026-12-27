import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, readJson } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "planner-save", 40, 3600);
    const body = await readJson<{ title?: string; bookId?: string | null; data?: unknown }>(req, 600_000);
    const title = (body.title || "Untitled campaign").toString().trim().slice(0, 140);
    if (!title) throw new ApiError("Give the campaign a title.");
    if (!body.data || typeof body.data !== "object" || !Array.isArray((body.data as { calendar?: unknown }).calendar)) {
      throw new ApiError("Campaign data is not valid.");
    }
    let bookId: string | null = null;
    if (body.bookId) {
      const book = await query<{ id: string }>("select id from books where id = $1 and author_id = $2", [body.bookId, user.id]);
      bookId = book[0]?.id ?? null;
    }
    const id = newId();
    await query("insert into campaigns (id, user_id, book_id, title, data) values ($1,$2,$3,$4,$5)", [
      id,
      user.id,
      bookId,
      title,
      JSON.stringify(body.data),
    ]);
    return json({ ok: true, id }, 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await guard(req, "planner-save", 80, 3600);
    const body = await readJson<{ id?: string; title?: string; data?: unknown }>(req, 600_000);
    const id = String(body.id ?? "");
    const rows = await query<{ user_id: string }>("select user_id from campaigns where id = $1", [id]);
    if (!rows.length) throw new ApiError("Campaign not found.", 404);
    if (rows[0].user_id !== user.id) throw new ApiError("This campaign is not yours.", 403);
    const title = (body.title || "").toString().trim().slice(0, 140);
    if (!title) throw new ApiError("Give the campaign a title.");
    if (!body.data || typeof body.data !== "object" || !Array.isArray((body.data as { calendar?: unknown }).calendar)) {
      throw new ApiError("Campaign data is not valid.");
    }
    await query("update campaigns set title = $1, data = $2, updated_at = now() where id = $3", [title, JSON.stringify(body.data), id]);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await guard(req, "planner-save", 40, 3600);
    const body = await readJson<{ id?: string }>(req);
    const id = String(body.id ?? "");
    const rows = await query<{ user_id: string }>("select user_id from campaigns where id = $1", [id]);
    if (!rows.length) throw new ApiError("Campaign not found.", 404);
    if (rows[0].user_id !== user.id) throw new ApiError("This campaign is not yours.", 403);
    await query("delete from campaigns where id = $1", [id]);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
