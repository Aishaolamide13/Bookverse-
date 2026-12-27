import { query } from "@/lib/db";
import { guard, handleError, json, ApiError, positiveInt } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "progress", 120, 600);
    const body = (await req.json().catch(() => ({}))) as { bookId?: string; percent?: number; chapter?: number };
    const bookId = String(body.bookId ?? "");
    if (!bookId) throw new ApiError("A book is required.");
    const percent = positiveInt(body.percent ?? 0, 100, "Progress");
    const chapter = positiveInt(body.chapter ?? 0, 100, "Chapter");
    const book = await query("select id from books where id = $1 and status = 'published'", [bookId]);
    if (!book.length) throw new ApiError("Book not found.", 404);

    await query(
      `insert into reading_progress (user_id, book_id, percent, chapter, updated_at) values ($1,$2,$3,$4,now())
       on conflict (user_id, book_id) do update set percent = greatest(reading_progress.percent, excluded.percent),
         chapter = excluded.chapter, updated_at = now()`,
      [user.id, bookId, percent, chapter],
    );
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
