import { query, transaction } from "./db";
import { postTransaction, saleLines } from "./ledger";
import { formatMoney } from "./money";
import { notify } from "./notify";
import { paystackConfig } from "./paystack";

export type OrderRow = {
  id: string;
  buyer_id: string;
  book_id: string | null;
  reference: string;
  amount_kobo: number;
  charge_amount_kobo: number | null;
  author_share_kobo: number;
  platform_fee_kobo: number;
  currency: string;
  status: string;
  payment_mode: string;
  paid_at: string | null;
};

/**
 * Marks an order paid only after Paystack verification (server verify or webhook).
 * Idempotent: the UPDATE only matches a pending order, and the ledger posting is keyed
 * on the order reference. Mismatched amounts are rejected.
 *
 * `amount_kobo` stays the Naira book price so author wallets keep one currency.
 * `charge_amount_kobo` is what the reader actually paid, in `currency`.
 */
export async function markOrderPaid(input: {
  reference: string;
  providerReference?: string;
  verifiedAmountKobo: number;
  currency?: string;
  paidAt?: string;
}): Promise<{ paid: boolean; reason?: string; order?: OrderRow }> {
  const mode = paystackConfig().mode;
  const result = await transaction(async (q) => {
    const rows = await q<OrderRow & { author_id: string | null; book_title: string | null }>(
      `select o.*, b.author_id, b.title as book_title from orders o
       left join books b on b.id = o.book_id
       where o.reference = $1`,
      [input.reference],
    );
    const order = rows[0];
    if (!order) return { paid: false, reason: "Order not found." };
    if (order.status === "paid") return { paid: true, order };
    if (order.status !== "pending") return { paid: false, reason: `Order is ${order.status}.` };
    if (input.verifiedAmountKobo !== (order.charge_amount_kobo ?? order.amount_kobo)) {
      return { paid: false, reason: "Verified amount does not match the order total." };
    }
    if ((input.currency ?? "NGN") !== order.currency) {
      return { paid: false, reason: "Currency mismatch." };
    }

    const updated = await q<OrderRow>(
      `update orders set status = 'paid', paid_at = $2, provider_reference = $3, payment_mode = $4
       where id = $1 and status = 'pending' returning *`,
      [order.id, input.paidAt ?? new Date().toISOString(), input.providerReference ?? input.reference, mode],
    );
    if (!updated.length) return { paid: true, order }; // Another verified callback won the race.

    await postTransaction(q, {
      kind: "book_sale",
      ref: order.reference,
      description: `Book sale — ${order.book_title ?? "BookVerse book"}`,
      mode,
      currency: "NGN",
      lines: saleLines(order.author_id ?? "house", order.amount_kobo, order.author_share_kobo),
    });

    await notify(q, {
      userId: order.buyer_id,
      kind: "success",
      title: "Your book is ready",
      body: `${order.book_title ?? "Your purchase"} is now in your library. Happy reading.`,
      href: `/library`,
    });
    if (order.author_id) {
      await notify(q, {
        userId: order.author_id,
        kind: "sale",
        title: "You made a sale",
        body: `${order.book_title ?? "Your book"} sold for ${formatMoney(order.amount_kobo, "NGN")}.`,
        href: `/dashboard/wallet`,
      });
    }
    return { paid: true, order: updated[0] };
  });
  return result as { paid: boolean; reason?: string; order?: OrderRow };
}

export async function hasBookAccess(userId: string | undefined, book: {
  id: string;
  author_id: string;
  is_free: boolean;
  status: string;
  price_kobo: number;
}): Promise<boolean> {
  if (!userId) return false;
  if (book.author_id === userId) return true;
  if (book.status !== "published") return false;
  if (book.is_free || book.price_kobo === 0) return true;
  const rows = await query<{ n: number }>(
    "select count(*)::int as n from orders where buyer_id = $1 and book_id = $2 and status = 'paid'",
    [userId, book.id],
  );
  return (rows[0]?.n ?? 0) > 0;
}
