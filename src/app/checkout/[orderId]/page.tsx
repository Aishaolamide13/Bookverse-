import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { formatMoney } from "@/lib/money";
import { isSupportedCurrency, paymentMethodsFor, type CurrencyCode } from "@/lib/currency";
import { paystackConfig } from "@/lib/paystack";
import { PayButton } from "./PayButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout" };

export default async function CheckoutPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/checkout/${orderId}`);

  const rows = await query<{
    id: string;
    buyer_id: string;
    status: string;
    amount_kobo: number;
    charge_amount_kobo: number | null;
    platform_fee_kobo: number;
    currency: string;
    payment_mode: string;
    book_id: string | null;
    title: string | null;
    slug: string | null;
    author_name: string | null;
    cover_file_id: string | null;
  }>(
    `select o.id, o.buyer_id, o.status, o.amount_kobo, o.charge_amount_kobo, o.platform_fee_kobo, o.currency, o.payment_mode, o.book_id,
       b.title, b.slug, b.cover_file_id, coalesce(u.pen_name, u.name) as author_name
     from orders o left join books b on b.id = o.book_id left join users u on u.id = b.author_id
     where o.id = $1`,
    [orderId],
  );
  const order = rows[0];
  if (!order) notFound();
  if (order.buyer_id !== user.id) notFound();
  if (order.status === "paid") redirect("/dashboard/library");

  const config = paystackConfig();
  const total = order.charge_amount_kobo ?? order.amount_kobo;
  const currency: CurrencyCode = isSupportedCurrency(order.currency) ? order.currency : "NGN";
  const methods = paymentMethodsFor(currency);

  return (
    <main style={{ minHeight: "100vh", padding: "30px 0 60px" }}>
      <div className="page" style={{ maxWidth: 940 }}>
        <div className="spread" style={{ marginBottom: 24 }}>
          <Link href={order.slug ? `/books/${order.slug}` : "/discover"} className="row small muted" style={{ gap: 6 }}>
            <Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} /> Back to the book
          </Link>
          <span className="tag"><Icon name="lock" size={12} /> Secure checkout</span>
        </div>

        <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)", gap: 22, alignItems: "start" }}>
          <div className="card card-lg stack" style={{ gap: 18 }}>
            <div>
              <div className="eyebrow" style={{ marginBottom: 6 }}>Your order</div>
              <h1 style={{ fontSize: 30 }}>One book, one quiet evening.</h1>
            </div>

            <div className="row" style={{ gap: 16, alignItems: "flex-start" }}>
              <BookCover book={{ title: order.title ?? "Book", cover_file_id: order.cover_file_id, author_name: order.author_name ?? "" }} size="md" />
              <div style={{ flex: 1 }}>
                <div className="serif" style={{ fontSize: 23, lineHeight: 1.2 }}>{order.title ?? "Book"}</div>
                <div className="small muted" style={{ marginTop: 3 }}>by {order.author_name ?? "BookVerse author"}</div>
                <div className="row" style={{ marginTop: 10, gap: 8 }}>
                  <span className="tag tag-plain">Ebook + manuscript download</span>
                  <span className="tag tag-plain">Lifetime access</span>
                </div>
              </div>
            </div>

            <hr className="hr" style={{ margin: 0 }} />

            <div className="stack" style={{ gap: 9 }}>
              <div className="spread small"><span className="muted">Quantity</span><span>1</span></div>
              <div className="spread small"><span className="muted">Subtotal</span><span>{formatMoney(total, order.currency)}</span></div>
              <div className="spread small"><span className="muted">BookVerse service fee</span><span>{formatMoney(0, order.currency)}</span></div>
              <div className="spread" style={{ marginTop: 4 }}>
                <span style={{ fontWeight: 700 }}>Total</span>
                <span className="serif" style={{ fontSize: 26 }}>{formatMoney(total, order.currency)}</span>
              </div>
            </div>

            <div className="row" style={{ gap: 12, alignItems: "flex-start", background: "#f8efdf", border: "1px solid #ecd9bb", borderRadius: 16, padding: 14 }}>
              <Mascot size={34} mood="idle" />
              <div className="tiny" style={{ color: "#6a4c2a", lineHeight: 1.6 }}>
                Your book unlocks the moment Paystack confirms the payment. Keep this tab open; we will bring you back here.
              </div>
            </div>
          </div>

          <div className="stack" style={{ gap: 16 }}>
            <div className="card card-pad stack" style={{ gap: 14 }}>
              <div className="spread">
                <span className="eyebrow">Payment method</span>
                <span className={`tag ${config.mode === "test" ? "tag-warn" : "tag-good"}`}>
                  {config.mode === "test" ? "Sandbox / test mode" : "Live"}
                </span>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                <div className="row" style={{ gap: 12, border: "1px solid var(--line)", borderRadius: 14, padding: 14, background: "#fffdf8" }}>
                  <div className="ledger-icon" style={{ background: "#e9f0f7", color: "#31506e" }}>
                    <Icon name="shield" size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Paystack · charged in {currency}</div>
                    <div className="tiny muted">
                      {methods.map((m) => m.label).join(" · ")}
                    </div>
                  </div>
                </div>
                <div className="row wrap" style={{ gap: 6 }}>
                  {methods.map((m) => (
                    <span key={m.id} className="tag tag-plain" title={m.note}>{m.label}</span>
                  ))}
                </div>
              </div>

              {!config.configured ? (
                <div className="notice notice-bad" style={{ flexDirection: "column", alignItems: "stretch" }}>
                  <b>Card payments are not switched on yet.</b>
                  <span className="tiny">
                    The BookVerse owner must add <code>PAYSTACK_SECRET_KEY</code> and <code>PAYSTACK_PUBLIC_KEY</code> to the server environment,
                    then restart the app. Create them at dashboard.paystack.com → Settings → API Keys &amp; Webhooks. This order stays pending; no charge was made.
                  </span>
                </div>
              ) : (
                <PayButton orderId={order.id} />
              )}

              {config.configured && config.mode === "test" && (
                <p className="tiny" style={{ color: "#8a6328", lineHeight: 1.6 }}>
                  <b>Honest notice:</b> this BookVerse deployment uses Paystack test keys. Use Paystack&apos;s test card.
                  No real money moves, and wallet earnings are test funds.
                </p>
              )}
              <p className="tiny muted" style={{ lineHeight: 1.6 }}>
                You will continue to Paystack&apos;s official secure page. BookVerse does not store card details. If you cancel, the order stays unpaid and no access is granted.
              </p>
            </div>

            <div className="soft" style={{ padding: 16 }}>
              <div className="row" style={{ gap: 8, marginBottom: 5 }}>
                <Icon name="check" size={14} style={{ color: "var(--good)" }} />
                <span className="small" style={{ fontWeight: 700 }}>Verified server-side</span>
              </div>
              <p className="tiny muted">Every payment is checked with Paystack on our server and again by signed webhook. A redirect alone can never mark an order paid.</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
