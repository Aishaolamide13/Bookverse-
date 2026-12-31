import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getWallet } from "@/lib/ledger";
import { formatMoney, humanDate } from "@/lib/money";
import { Icon } from "@/components/Icon";
import { EmptyState } from "@/components/Ui";
import { ROLE_INFO } from "@/lib/constants";
import { MimoSignal } from "@/components/mimo/MimoSignal";

export const metadata = { title: "Wallet" };
export const dynamic = "force-dynamic";

type Entry = {
  id: string;
  description: string;
  kind: string;
  mode: string;
  amount_kobo: number;
  direction: string;
  created_at: string;
  ref: string;
};

export default async function WalletPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const wallet = await getWallet(user.id);
  const entries = await query<Entry>(
    `select e.id, t.description, t.kind, t.mode, e.amount_kobo, e.direction, e.created_at, t.ref
     from ledger_entries e join ledger_transactions t on t.id = e.txn_id
     where e.account = $1 order by e.created_at desc limit 40`,
    [`user:${user.id}:available`],
  );

  const breakdown = await query<{ title: string | null; units: number; gross: number; share: number; fee: number }>(
    `select b.title, count(o.id)::int as units, sum(o.amount_kobo)::bigint as gross,
       sum(o.author_share_kobo)::bigint as share, sum(o.platform_fee_kobo)::bigint as fee
     from orders o left join books b on b.id = o.book_id
     where o.status = 'paid' and b.author_id = $1
     group by b.title order by share desc limit 10`,
    [user.id],
  );

  const sales = await query<{ n: number; gross: number }>(
    `select count(*)::int as n, coalesce(sum(amount_kobo),0)::bigint as gross from orders o
     join books b on b.id = o.book_id where b.author_id = $1 and o.status = 'paid'`,
    [user.id],
  );
  const hasLive = entries.some((e) => e.mode === "live");
  const testFunds = !hasLive;
  const latest = entries[0];
  const recentEntry = latest && Date.now() - new Date(latest.created_at).getTime() < 24 * 60 * 60 * 1000 ? latest : null;

  return (
    <>
      {recentEntry && <MimoSignal event="wallet_update" once={`wallet:${recentEntry.id}`} />}
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Earnings · {ROLE_INFO[user.primary_role]?.label ?? user.primary_role}</div>
          <h1>Wallet</h1>
          <p className="muted" style={{ marginTop: 6 }}>Each sale is recorded twice so the numbers always match. The record cannot be edited by hand.</p>
        </div>
        <Link href="/dashboard/books" className="btn btn-ghost btn-sm"><Icon name="book" size={14} /> My books</Link>
      </div>

      {testFunds && (
        <div className="notice" style={{ marginBottom: 18, borderColor: "#e6cfa4", background: "#fbf1dc" }}>
          <span style={{ fontSize: 18 }}>🧪</span>
          <div>
            <b>Demo money — not real, and cannot be withdrawn.</b>{" "}
            Sales in this beta are simulated so the money record can be tested. No payout service is connected yet, and withdrawals are switched off.
            {hasLive && " Some live entries exist; they are marked in the list."}
          </div>
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.25fr) minmax(280px,0.75fr)", gap: 18, alignItems: "stretch" }}>
        <div className="wallet-hero stack" style={{ gap: 18 }}>
          <div className="spread" style={{ alignItems: "flex-start" }}>
            <div>
              <div className="tiny" style={{ letterSpacing: "0.16em", textTransform: "uppercase", opacity: 0.7 }}>Available balance</div>
              <div className="wallet-amount" style={{ marginTop: 8 }}>{formatMoney(wallet.available)}</div>
            </div>
            <span className="tag" style={{ background: "rgba(255,255,255,0.1)", borderColor: "rgba(255,255,255,0.2)", color: "#f3dfc2" }}>
              {testFunds ? "Test funds" : "Live funds"}
            </span>
          </div>
          <div className="row wrap" style={{ gap: 26 }}>
            <div>
              <div className="tiny" style={{ opacity: 0.65 }}>Pending</div>
              <div className="serif" style={{ fontSize: 22 }}>{formatMoney(wallet.pending)}</div>
            </div>
            <div>
              <div className="tiny" style={{ opacity: 0.65 }}>Lifetime earnings</div>
              <div className="serif" style={{ fontSize: 22 }}>{formatMoney(wallet.lifetime)}</div>
            </div>
            <div>
              <div className="tiny" style={{ opacity: 0.65 }}>Paid sales</div>
              <div className="serif" style={{ fontSize: 22 }}>{sales[0]?.n ?? 0}</div>
            </div>
          </div>
          <div className="row wrap" style={{ gap: 8 }}>
            <button className="btn btn-sm" disabled style={{ background: "rgba(255,255,255,0.12)", borderColor: "rgba(255,255,255,0.18)", color: "#f0dfc7", cursor: "not-allowed" }}>
              <Icon name="wallet" size={14} /> Withdraw
            </button>
            <span className="tiny" style={{ color: "#e7d1b3", opacity: 0.9 }}>Withdrawals will open when live payments and payouts are connected.</span>
          </div>
        </div>

        <div className="card card-pad stack" style={{ gap: 12 }}>
          <div className="spread">
            <span className="eyebrow">Where the money goes</span>
            <Icon name="shield" size={15} style={{ color: "var(--sage)" }} />
          </div>
          <div className="stack" style={{ gap: 9 }}>
            <div className="spread small"><span className="muted">Book price (gross)</span><b>{formatMoney(Number(sales[0]?.gross ?? 0))}</b></div>
            <div className="spread small"><span className="muted">Author share (85%)</span><b>{formatMoney(wallet.lifetime)}</b></div>
            <div className="spread small"><span className="muted">Platform share (15%)</span><b>{formatMoney(Number(sales[0]?.gross ?? 0) - wallet.lifetime)}</b></div>
            <div className="spread small"><span className="muted">Money type</span><span className={`tag ${testFunds ? "tag-warn" : "tag-good"}`}>{testFunds ? "Test" : "Live"}</span></div>
          </div>
          <hr className="hr" style={{ margin: "4px 0" }} />
          <p className="tiny muted" style={{ lineHeight: 1.65 }}>
            Each sale records the full price, the author’s 85% and BookVerse’s 15%. Nothing is edited by hand.
          </p>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.3fr) minmax(0,0.7fr)", gap: 18, marginTop: 18, alignItems: "start" }}>
        <div className="card card-pad">
          <div className="spread" style={{ marginBottom: 6 }}>
            <h2 style={{ fontSize: 22 }}>Transaction history</h2>
            <span className="tiny muted">{entries.length} entries</span>
          </div>
          {entries.length === 0 ? (
            <EmptyState title="No earnings yet." body="Publish a book and share the sample. Sales will appear here as clean ledger entries." mood="idle" />
          ) : (
            <div className="stack">
              {entries.map((entry) => (
                <div key={entry.id} className="ledger-row">
                  <div className="ledger-icon"><Icon name={entry.kind === "book_sale" ? "book" : "wallet"} size={17} /></div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{entry.description}</div>
                    <div className="tiny muted">
                      {humanDate(entry.created_at)} · {entry.kind === "book_sale" ? "Book sale" : entry.kind}
                      {" · "}
                      <span className={entry.mode === "live" ? "tag tag-good" : "tag tag-warn"} style={{ padding: "1px 7px", fontSize: 10 }}>
                        {entry.mode === "live" ? "Verified live" : "Simulated"}
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, color: "var(--good)" }}>+{formatMoney(entry.amount_kobo)}</div>
                    <div className="tiny muted">Author share</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card card-pad">
          <h2 style={{ fontSize: 22, marginBottom: 10 }}>Earnings by book</h2>
          {breakdown.length === 0 ? (
            <p className="small muted">No paid sales yet. Free reads still reach readers.</p>
          ) : (
            <div className="stack" style={{ gap: 14 }}>
              {breakdown.map((row, i) => (
                <div key={i}>
                  <div className="spread" style={{ marginBottom: 5 }}>
                    <span className="small" style={{ fontWeight: 600 }}>{row.title ?? "Deleted book"}</span>
                    <span className="small">{formatMoney(Number(row.share))}</span>
                  </div>
                  <div className="meter"><span style={{ width: `${Math.max(4, (Number(row.share) / Math.max(1, Number(breakdown[0].share))) * 100)}%` }} /></div>
                  <div className="tiny muted" style={{ marginTop: 4 }}>{row.units} {row.units === 1 ? "sale" : "sales"} · gross {formatMoney(Number(row.gross))} · fee {formatMoney(Number(row.fee))}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
