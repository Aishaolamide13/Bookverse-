import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, optionalText, positiveInt } from "@/lib/http";
import { hasBookAccess } from "@/lib/orders";
import { notify } from "@/lib/notify";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "review", 12, 3600);
    const body = (await req.json().catch(() => ({}))) as { bookId?: string; rating?: number; body?: string };
    const bookId = String(body.bookId ?? "");
    const rating = positiveInt(body.rating ?? 0, 5, "Rating");
    if (rating < 1) throw new ApiError("Choose a rating from 1 to 5 stars.");
    const text = optionalText(body.body, 2000);
    if (text.length < 10) throw new ApiError("Write at least 10 characters in your review.");

    const rows = await query<{ id: string; author_id: string; slug: string; is_free: boolean; status: string; price_kobo: number; title: string }>(
      "select id, author_id, slug, is_free, status, price_kobo, title from books where id = $1",
      [bookId],
    );
    const book = rows[0];
    if (!book || book.status !== "published") throw new ApiError("Book not found.", 404);
    if (!(await hasBookAccess(user.id, book))) throw new ApiError("You need the book before you can review it.", 403);

    await query(
      `insert into reviews (id, book_id, user_id, rating, body) values ($1,$2,$3,$4,$5)
       on conflict (book_id, user_id) do update set rating = excluded.rating, body = excluded.body, created_at = now()`,
      [newId(), bookId, user.id, rating, text],
    );
    await notify(query, {
      userId: book.author_id,
      kind: "review",
      title: "A new reader review",
      body: `${user.name} rated ${book.title} ${rating}/5.`,
      href: `/books/${book.slug}`,
    });
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
