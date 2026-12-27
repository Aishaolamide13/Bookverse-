import { query } from "@/lib/db";
import { guard, handleError, json, ApiError } from "@/lib/http";
import { verifyTransaction, PaystackError } from "@/lib/paystack";
import { markOrderPaid } from "@/lib/orders";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "payment-verify", 20, 600);
    const body = (await req.json().catch(() => ({}))) as { reference?: string };
    const reference = String(body.reference ?? "").trim();
    if (!reference || reference.length > 100) throw new ApiError("A payment reference is required.");

    const orders = await query<{ id: string; buyer_id: string; status: string; amount_kobo: number; currency: string }>(
      "select id, buyer_id, status, amount_kobo, currency from orders where reference = $1",
      [reference],
    );
    const order = orders[0];
    if (!order) throw new ApiError("Order not found.", 404);
    if (order.buyer_id !== user.id) throw new ApiError("This payment belongs to another account.", 403);
    if (order.status === "paid") return json({ ok: true, paid: true });

    const verified = await verifyTransaction(reference);
    if (verified.status !== "success") {
      await query("update orders set status = 'failed', failure_reason = $2 where id = $1 and status = 'pending'", [
        order.id,
        verified.gateway_response?.slice(0, 200) ?? verified.status,
      ]);
      return json({ ok: false, paid: false, error: "The payment was not completed. You can try again." }, 200);
    }
    const result = await markOrderPaid({
      reference,
      providerReference: verified.reference,
      verifiedAmountKobo: verified.amount,
      currency: verified.currency,
      paidAt: verified.paid_at,
    });
    if (!result.paid) {
      return json({ ok: false, paid: false, error: result.reason ?? "Could not confirm this payment." }, 409);
    }
    return json({ ok: true, paid: true, orderId: result.order?.id });
  } catch (error) {
    if (error instanceof PaystackError) {
      return json({ ok: false, error: error.message }, 502);
    }
    return handleError(error);
  }
}
