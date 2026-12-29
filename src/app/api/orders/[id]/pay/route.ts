import { query } from "@/lib/db";
import { guard, handleError, json, ApiError } from "@/lib/http";
import { appUrl, initializeTransaction, paystackConfig, PaystackError } from "@/lib/paystack";
import { isSupportedCurrency, paystackChannelsFor } from "@/lib/currency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "order-pay", 15, 600);
    const { id } = await params;
    const rows = await query<{
      id: string;
      buyer_id: string;
      reference: string;
      amount_kobo: number;
      charge_amount_kobo: number | null;
      currency: string;
      status: string;
      book_title: string | null;
    }>(
      `select o.id, o.buyer_id, o.reference, o.amount_kobo, o.charge_amount_kobo, o.currency, o.status, b.title as book_title
       from orders o left join books b on b.id = o.book_id where o.id = $1`,
      [id],
    );
    const order = rows[0];
    if (!order) throw new ApiError("Order not found.", 404);
    if (order.buyer_id !== user.id) throw new ApiError("This order belongs to another account.", 403);
    if (order.status === "paid") return json({ ok: true, alreadyPaid: true, redirect: "/dashboard/library" });
    if (order.status !== "pending") throw new ApiError("This order is no longer payable.");

    const config = paystackConfig();
    if (!config.configured) {
      return json(
        {
          ok: false,
          error:
            "Card payments are not switched on yet. The BookVerse owner must add PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY in the server environment.",
          configured: false,
        },
        503,
      );
    }

    const currency = isSupportedCurrency(order.currency) ? order.currency : "NGN";
    const init = await initializeTransaction({
      email: user.email,
      amountKobo: order.charge_amount_kobo ?? order.amount_kobo,
      currency,
      channels: paystackChannelsFor(currency),
      reference: order.reference,
      callbackUrl: `${appUrl()}/checkout/callback`,
      metadata: {
        bookverse_order: order.id,
        book_title: order.book_title,
        buyer_name: user.name,
      },
    });
    return json({ ok: true, url: init.authorization_url });
  } catch (error) {
    if (error instanceof PaystackError) {
      return json({ ok: false, error: error.message }, 502);
    }
    return handleError(error);
  }
}
