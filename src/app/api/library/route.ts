import { query } from "@/lib/db";
import { guard, handleError, json, ApiError } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "reading-list", 40, 600);
    const body = (await req.json().catch(() => ({}))) as { bookId?: string };
    const bookId = String(body.bookId ?? "");
    if (!bookId) throw new ApiError("A book is required.");
    const book = await query("select id from books where id = $1 and status = 'published'", [bookId]);
    if (!book.length) throw new ApiError("Book not found.", 404);

    const existing = await query("select 1 from reading_list where user_id = $1 and book_id = $2", [user.id, bookId]);
    if (existing.length) {
      await query("delete from reading_list where user_id = $1 and book_id = $2", [user.id, bookId]);
      return json({ ok: true, inList: false });
    }
    await query("insert into reading_list (user_id, book_id) values ($1,$2)", [user.id, bookId]);
    return json({ ok: true, inList: true });
  } catch (error) {
    return handleError(error);
  }
}
