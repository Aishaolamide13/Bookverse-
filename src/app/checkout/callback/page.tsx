import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { verifyTransaction, PaystackError, paystackConfig } from "@/lib/paystack";
import { markOrderPaid } from "@/lib/orders";
import { Mascot } from "@/components/Mascot";
import { Icon } from "@/components/Icon";
import { formatMoney } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payment result" };

export default async function CallbackPage({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const reference = (sp.reference || sp.trxref || "").slice(0, 100);
  if (!user) redirect(`/login?next=/checkout/callback${reference ? `?reference=${encodeURIComponent(reference)}` : ""}`);

  let state: "success" | "pending" | "failed" | "missing" = "missing";
  let message = "";
  let order: { id: string; title: string | null; slug: string | null; amount_kobo: number; charge_amount_kobo: number | null; currency: string; status: string; payment_mode: string } | null = null;

  if (reference) {
    const rows = await query<{
      id: string;
      buyer_id: string;
      status: string;
      amount_kobo: number;
      charge_amount_kobo: number | null;
      currency: string;
      payment_mode: string;
      title: string | null;
      slug: string | null;
    }>(
      `select o.id, o.buyer_id, o.status, o.amount_kobo, o.charge_amount_kobo, o.currency, o.payment_mode, b.title, b.slug
       from orders o left join books b on b.id = o.book_id where o.reference = $1`,
      [reference],
    );
    const found = rows[0];
    if (found && found.buyer_id === user.id) {
      order = found;
      if (found.status === "paid") {
        state = "success";
      } else if (!paystackConfig().configured) {
        state = "pending";
        message = "Paystack is not configured on this deployment, so no payment can be verified yet.";
      } else {
        try {
          const verified = await verifyTransaction(reference);
          if (verified.status === "success") {
            const result = await markOrderPaid({
              reference,
              providerReference: verified.reference,
              verifiedAmountKobo: verified.amount,
              currency: verified.currency,
              paidAt: verified.paid_at,
            });
            if (result.paid) {
              state = "success";
              order = { ...found, status: "paid" };
            } else {
              state = "failed";
              message = result.reason || "We could not match this payment to your order.";
            }
          } else {
            state = "failed";
            message =
              verified.status === "abandoned"
                ? "The payment was cancelled. You were not charged."
                : "The payment did not complete. You were not charged.";
            await query("update orders set status = 'failed', failure_reason = $2 where id = $1 and status = 'pending'", [
              found.id,
              verified.status,
            ]);
          }
        } catch (error) {
          state = "pending";
          message =
            error instanceof PaystackError
              ? error.message
              : "We could not reach Paystack to verify the payment. Your order is still pending; refresh in a moment.";
        }
      }
    } else {
      state = "failed";
      message = "We could not find that order on your account.";
    }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "30px 0" }}>
      <div className="card card-lg" style={{ width: "min(560px, calc(100% - 32px))", textAlign: "center" }}>
        <div className="row" style={{ justifyContent: "center", marginBottom: 10 }}>
          <Mascot size={92} mood={state === "success" ? "happy" : state === "failed" ? "think" : "idle"} />
        </div>
        <div className="eyebrow" style={{ marginBottom: 8 }}>
          {state === "success" ? "Payment confirmed" : state === "failed" ? "Payment not completed" : "Payment status"}
        </div>
        <h1 style={{ fontSize: 34 }}>
          {state === "success"
            ? "Your book is ready."
            : state === "failed"
              ? "Nothing was charged."
              : state === "pending"
                ? "We are still checking."
                : "No payment reference."}
        </h1>
        <p className="muted" style={{ marginTop: 10 }}>
          {state === "success"
            ? "Paystack confirmed the payment on our server. The book is in your library now."
            : message || "Open your library to see the books you own."}
        </p>

        {order && state === "success" && (
          <div className="soft" style={{ padding: 16, marginTop: 20, textAlign: "left" }}>
            <div className="spread">
              <div>
                <div style={{ fontWeight: 600 }}>{order.title ?? "Your book"}</div>
                <div className="tiny muted">Order confirmed · {formatMoney(order.charge_amount_kobo ?? order.amount_kobo, order.currency)}</div>
              </div>
              <span className="tag tag-good"><Icon name="check" size={12} /> Paid</span>
            </div>
            {order.payment_mode === "test" && (
              <p className="tiny" style={{ color: "#8a6328", marginTop: 8 }}>
                Sandbox payment. This confirms the flow, not real money. Author wallet funds are test funds.
              </p>
            )}
          </div>
        )}

        <div className="stack" style={{ gap: 9, marginTop: 24 }}>
          {state === "success" && <Link href="/dashboard/library" className="btn btn-lg">Go to my library</Link>}
          {state !== "success" && order?.slug && <Link href={`/books/${order.slug}`} className="btn">Back to the book</Link>}
          {state !== "success" && <Link href="/discover" className="btn btn-ghost">Browse the shelf</Link>}
          <Link href="/dashboard" className="small muted">Return to dashboard</Link>
        </div>
      </div>
    </main>
  );
}
