import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { formatMoney, humanDate } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Marketplace" };

export default async function AdminMarketplacePage() {
  await requireAdmin();
  const [listings, proposals, orders] = await Promise.all([
    query<{ id: string; title: string; category: string; price_kobo: number; delivery_days: number; created_at: string; provider: string }>(
      `select l.id, l.title, l.category, l.price_kobo, l.delivery_days, l.created_at, coalesce(u.pen_name, u.name) as provider
       from service_listings l join users u on u.id = l.provider_id order by l.created_at desc limit 40`,
    ).catch(() => []),
    query<{ id: string; title: string; amount_kobo: number; status: string; created_at: string; client_name: string; provider_name: string }>(
      `select p.id, p.title, p.amount_kobo, p.status, p.created_at,
         coalesce(c.pen_name, c.name) as client_name, coalesce(pr.pen_name, pr.name) as provider_name
       from proposals p join users c on c.id = p.client_id join users pr on pr.id = p.provider_id
       order by p.created_at desc limit 40`,
    ).catch(() => []),
    query<{ id: string; title: string; amount_kobo: number; status: string; created_at: string; client_name: string; provider_name: string }>(
      `select o.id, o.title, o.amount_kobo, o.status, o.created_at,
         coalesce(c.pen_name, c.name) as client_name, coalesce(pr.pen_name, pr.name) as provider_name
       from service_orders o join users c on c.id = o.client_id join users pr on pr.id = o.provider_id
       order by o.created_at desc limit 40`,
    ).catch(() => []),
  ]);

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Community</span>
          <h1>Marketplace</h1>
          <p>Service listings, proposals and orders between readers, authors and book professionals. Read only: work and money move on the members&apos; own pages.</p>
        </div>
      </div>

      <div className="adm-card">
        <h2>Service listings ({listings.length})</h2>
        <div className="adm-table-wrap" style={{ marginTop: 4 }}>
          <table>
            <thead><tr><th>Service</th><th>Provider</th><th>Category</th><th>Price</th><th>Days</th><th>Listed</th></tr></thead>
            <tbody>
              {listings.length === 0 && <tr><td colSpan={6} className="adm-empty">No listings yet.</td></tr>}
              {listings.map((l) => (
                <tr key={l.id}>
                  <td><b>{l.title}</b></td>
                  <td>{l.provider}</td>
                  <td>{l.category}</td>
                  <td>{formatMoney(l.price_kobo)}</td>
                  <td>{l.delivery_days}</td>
                  <td className="adm-muted">{humanDate(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-card">
        <h2>Proposals ({proposals.length})</h2>
        <div className="adm-table-wrap" style={{ marginTop: 4 }}>
          <table>
            <thead><tr><th>Proposal</th><th>From</th><th>To</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {proposals.length === 0 && <tr><td colSpan={6} className="adm-empty">No proposals yet.</td></tr>}
              {proposals.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.title}</b></td>
                  <td>{p.client_name}</td>
                  <td>{p.provider_name}</td>
                  <td>{formatMoney(p.amount_kobo)}</td>
                  <td><span className="adm-pill adm-pill--muted">{p.status}</span></td>
                  <td className="adm-muted">{humanDate(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-card">
        <h2>Service orders ({orders.length})</h2>
        <div className="adm-table-wrap" style={{ marginTop: 4 }}>
          <table>
            <thead><tr><th>Order</th><th>Client</th><th>Provider</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {orders.length === 0 && <tr><td colSpan={6} className="adm-empty">No service orders yet.</td></tr>}
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><b>{o.title}</b></td>
                  <td>{o.client_name}</td>
                  <td>{o.provider_name}</td>
                  <td>{formatMoney(o.amount_kobo)}</td>
                  <td><span className="adm-pill adm-pill--muted">{o.status}</span></td>
                  <td className="adm-muted">{humanDate(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
