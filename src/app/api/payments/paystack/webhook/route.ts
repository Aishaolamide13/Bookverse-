import { json } from "@/lib/http";
import { verifyWebhookSignature } from "@/lib/paystack";
import { markOrderPaid } from "@/lib/orders";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > 1_000_000) return json({ ok: false }, 413);
  const raw = await req.text();
  if (raw.length > 1_000_000) return json({ ok: false }, 413);
  const signature = req.headers.get("x-paystack-signature");
  if (!verifyWebhookSignature(raw, signature)) {
    return json({ ok: false }, 401);
  }
  let event: {
    event?: string;
    data?: { status?: string; reference?: string; amount?: number; currency?: string; paid_at?: string };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return json({ ok: false }, 400);
  }

  if (event.event === "charge.success" && event.data?.reference && typeof event.data.amount === "number") {
    if (event.data.status && event.data.status !== "success") return json({ ok: true, ignored: true });
    try {
      const result = await markOrderPaid({
        reference: event.data.reference,
        providerReference: event.data.reference,
        verifiedAmountKobo: event.data.amount,
        currency: event.data.currency,
        paidAt: event.data.paid_at,
      });
      if (!result.paid) console.warn("[paystack webhook] not marked paid:", result.reason);
    } catch (error) {
      console.error("[paystack webhook]", error);
      return json({ ok: false }, 500); // Paystack retries a 5xx.
    }
  }
  return json({ ok: true });
}
