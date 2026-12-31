import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { formatMoney, humanDate } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Payments" };

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  await requireAdmin();
  const { mode = "all" } = await searchParams;
  const filter = mode === "live" || mode === "test" ? mode : "";
  const [rows, totals] = await Promise.all([
    query<{
      id: string; reference: string; amount_kobo: number; charge_amount_kobo: number | null; author_share_kobo: number;
      platform_fee_kobo: number; currency: string; status: string; payment_mode: string; provider: string;
      created_at: string; paid_at: string | null; buyer_name: string; book_title: string | null;
    }>(
      `select o.id, o.reference, o.amount_kobo, o.charge_amount_kobo, o.author_share_kobo, o.platform_fee_kobo, o.currency,
         o.status, o.payment_mode, o.provider, o.created_at, o.paid_at,
         coalesce(u.pen_name, u.name) as buyer_name, b.title as book_title
       from orders o left join users u on u.id = o.buyer_id left join books b on b.id = o.book_id
       where ($1 = '' or o.payment_mode = $1)
       order by o.created_at desc limit 80`,
      [filter],
    ).catch(() => []),
    query<{ mode: string; status: string; n: number; total: number; fees: number }>(
      `select payment_mode as mode, status, count(*)::int as n, coalesce(sum(amount_kobo),0)::int as total, coalesce(sum(platform_fee_kobo),0)::int as fees
       from orders group by payment_mode, status`,
    ).catch(() => []),
  ]);

  const pick = (m: string, s = "paid") => totals.find((t) => t.mode === m && t.status === s) ?? { n: 0, total: 0, fees: 0 };

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Money</span>
          <h1>Payments</h1>
          <p>Orders from Paystack and test funds, kept apart. This page is read only: admins never change a balance or a ledger entry. Refunds and payouts run through the payment provider.</p>
        </div>
      </div>

      <div className="adm-grid">
        <div className="adm-stat">
          <span>Live paid</span>
          <b>{formatMoney(pick("live").total)}</b>
          <small>{pick("live").n} orders · fees {formatMoney(pick("live").fees)}</small>
        </div>
        <div className="adm-stat">
          <span>Test paid</span>
          <b>{formatMoney(pick("test").total)}</b>
          <small>{pick("test").n} orders · test money only</small>
        </div>
        <div className="adm-stat">
          <span>Pending</span>
          <b>{pick("live", "pending").n + pick("test", "pending").n}</b>
          <small>Not paid yet</small>
        </div>
        <div className="adm-stat">
          <span>Failed</span>
          <b>{pick("live", "failed").n + pick("test", "failed").n}</b>
          <small>No access given</small>
        </div>
      </div>

      <div className="adm-tabs">
        <Link href="/admin/payments" className={!filter ? "on" : ""}>All</Link>
        <Link href="/admin/payments?mode=live" className={filter === "live" ? "on" : ""}>Live money</Link>
        <Link href="/admin/payments?mode=test" className={filter === "test" ? "on" : ""}>Test money</Link>
      </div>

      <div className="adm-table-wrap">
        <table>
          <thead>
            <tr><th>Order</th><th>Buyer</th><th>Book</th><th>Amount</th><th>Author share</th><th>Fee</th><th>Mode</th><th>Status</th><th>Date</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={9} className="adm-empty">No orders in this filter.</td></tr>}
            {rows.map((o) => (
              <tr key={o.id}>
                <td><b style={{ fontFamily: "monospace", fontWeight: 400, fontSize: 12 }}>{o.reference}</b></td>
                <td>{o.buyer_name}</td>
                <td>{o.book_title || "—"}</td>
                <td>{formatMoney(o.amount_kobo)}</td>
                <td>{formatMoney(o.author_share_kobo)}</td>
                <td>{formatMoney(o.platform_fee_kobo)}</td>
                <td>{o.payment_mode === "live" ? <span className="adm-pill admin-pill--gold">Live</span> : <span className="adm-pill adm-pill--muted">Test</span>}</td>
                <td>
                  {o.status === "paid" ? <span className="adm-pill">Paid</span> : o.status === "failed" ? <span className="adm-pill adm-pill--ox">{o.status}</span> : <span className="adm-pill adm-pill--muted">{o.status}</span>}
                </td>
                <td className="adm-muted">{humanDate(o.paid_at || o.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
