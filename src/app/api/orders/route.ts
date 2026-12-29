import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, oneOf } from "@/lib/http";
import { splitSale } from "@/lib/money";
import { convertFromNgnKobo } from "@/lib/currency";
import { viewerCurrency } from "@/lib/geo";
import { paystackConfig } from "@/lib/paystack";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "order-create", 20, 600);
    const body = (await req.json().catch(() => ({}))) as { bookId?: string };
    const bookId = oneOf(body.bookId, [String(body.bookId ?? "")], "Book");
    const books = await query<{
      id: string;
      author_id: string;
      title: string;
      price_kobo: number;
      is_free: boolean;
      status: string;
    }>("select id, author_id, title, price_kobo, is_free, status from books where id = $1", [bookId]);
    const book = books[0];
    if (!book || book.status !== "published") throw new ApiError("That book is not available.", 404);
    if (book.author_id === user.id) throw new ApiError("This is your own book. Read it from your library.");

    const paid = await query<{ id: string }>(
      "select id from orders where buyer_id = $1 and book_id = $2 and status = 'paid' limit 1",
      [user.id, book.id],
    );
    if (paid.length) return json({ ok: true, alreadyOwned: true });
    if (book.is_free || book.price_kobo === 0) throw new ApiError("This book is free. Open it from Discover.");

    const split = splitSale(book.price_kobo);
    const currency = await viewerCurrency();
    const chargeAmountKobo = convertFromNgnKobo(split.amountKobo, currency);
    const id = newId();
    const reference = `bv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    await query(
      `insert into orders (id, buyer_id, book_id, reference, amount_kobo, charge_amount_kobo, author_share_kobo, platform_fee_kobo, currency, status, payment_mode)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending',$10)`,
      [
        id,
        user.id,
        book.id,
        reference,
        split.amountKobo,
        chargeAmountKobo,
        split.authorShareKobo,
        split.platformFeeKobo,
        currency,
        paystackConfig().mode,
      ],
    );
    return json({ ok: true, orderId: id, currency, chargeAmountKobo }, 201);
  } catch (error) {
    return handleError(error);
  }
}
