import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { formatMoney, humanDate, relativeTime } from "@/lib/money";
import { BarChart, DonutChart, LineChart } from "./Charts";

export const dynamic = "force-dynamic";

async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch {
    return fallback;
  }
}

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [userRows, bookRows, orderRows, reportRows, clubRows, aiRows, auditRows, ordersByDay, usersByDay, genreRows] = await Promise.all([
    safe(query<{ n: number; admins: number; verified: number }>("select count(*)::int as n, count(*) filter (where is_admin)::int as admins, count(*) filter (where email_verified)::int as verified from users"), [{ n: 0, admins: 0, verified: 0 }]),
    safe(query<{ status: string; n: number }>("select status, count(*)::int as n from books group by status"), [] as { status: string; n: number }[]),
    safe(query<{ mode: string; status: string; n: number; total: number }>("select payment_mode as mode, status, count(*)::int as n, coalesce(sum(amount_kobo),0)::int as total from orders group by payment_mode, status"), [] as { mode: string; status: string; n: number; total: number }[]),
    safe(query<{ n: number }>("select count(*)::int as n from reports where status = 'open'"), [{ n: 0 }]),
    safe(query<{ n: number }>("select count(*)::int as n from clubs"), [{ n: 0 }]),
    safe(query<{ conv: number; msg: number }>("select (select count(*)::int from ai_conversations) as conv, (select count(*)::int from ai_messages) as msg"), [{ conv: 0, msg: 0 }]),
    safe(
      query<{ action: string; target_type: string; target_id: string; created_at: string; admin_name: string | null }>(
        `select a.action, a.target_type, a.target_id, a.created_at, coalesce(u.pen_name, u.name) as admin_name
         from admin_audit_log a left join users u on u.id = a.admin_id order by a.created_at desc limit 8`,
      ),
      [] as { action: string; target_type: string; target_id: string; created_at: string; admin_name: string | null }[],
    ),
    safe(
      query<{ label: string; n: number }>(
        `select to_char(d, 'Dy') as label, count(o.id)::int as n
         from generate_series(current_date - interval '6 days', current_date, interval '1 day') d
         left join orders o on o.created_at::date = d::date and o.status = 'paid'
         group by d order by d`,
      ),
      [] as { label: string; n: number }[],
    ),
    safe(
      query<{ label: string; n: number }>(
        `select to_char(d, 'DD Mon') as label, (select count(*)::int from users u where u.created_at::date = d::date) as n
         from generate_series(current_date - interval '13 days', current_date, interval '1 day') d
         order by d`,
      ),
      [] as { label: string; n: number }[],
    ),
    safe(
      query<{ genre: string; n: number }>("select genre, count(*)::int as n from books group by genre order by n desc limit 6"),
      [] as { genre: string; n: number }[],
    ),
  ]);

  const users = userRows[0];
  const statusCount = (s: string) => bookRows.find((b) => b.status === s)?.n ?? 0;
  const totalBooks = bookRows.reduce((s, b) => s + b.n, 0);
  const paid = (mode: string) => orderRows.filter((o) => o.mode === mode && o.status === "paid");
  const paidTest = paid("test");
  const paidLive = paid("live");
  const sum = (rows: { n: number; total: number }[]) => rows.reduce((s, r) => s + r.total, 0);
  const count = (rows: { n: number }[]) => rows.reduce((s, r) => s + r.n, 0);

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Overview</span>
          <h1>The library, after hours.</h1>
          <p>Real counts from the live database. Money for test and live payments is shown apart. Admins read the ledger; admins cannot edit balances.</p>
        </div>
      </div>

      <div className="adm-grid">
        <div className="adm-stat">
          <span>People</span>
          <b>{users.n}</b>
          <small>{users.verified} email confirmed · {users.admins} {users.admins === 1 ? "admin" : "admins"}</small>
        </div>
        <div className="adm-stat">
          <span>Books</span>
          <b>{totalBooks}</b>
          <small>{statusCount("published")} live · {statusCount("draft")} draft{statusCount("suspended") ? ` · ${statusCount("suspended")} suspended` : ""}</small>
        </div>
        <div className="adm-stat">
          <span>Live sales</span>
          <b>{formatMoney(sum(paidLive))}</b>
          <small>{count(paidLive)} paid {count(paidLive) === 1 ? "order" : "orders"} · live money</small>
        </div>
        <div className="adm-stat">
          <span>Test sales</span>
          <b>{formatMoney(sum(paidTest))}</b>
          <small>{count(paidTest)} paid {count(paidTest) === 1 ? "order" : "orders"} · test money</small>
        </div>
        <div className="adm-stat">
          <span>Open reports</span>
          <b>{reportRows[0]?.n ?? 0}</b>
          <small>Waiting for a decision</small>
        </div>
        <div className="adm-stat">
          <span>Reading clubs</span>
          <b>{clubRows[0]?.n ?? 0}</b>
          <small>Rooms open to readers</small>
        </div>
        <div className="adm-stat">
          <span>AI chats</span>
          <b>{aiRows[0]?.conv ?? 0}</b>
          <small>{aiRows[0]?.msg ?? 0} messages with Mimo</small>
        </div>
      </div>

      <div className="adm-charts">
        <DonutChart
          title="Books by status"
          note="Where every book stands right now."
          data={[
            { label: "Live", value: statusCount("published"), color: "#1F3D36" },
            { label: "Draft", value: statusCount("draft"), color: "#E0A83A" },
            { label: "Suspended", value: statusCount("suspended"), color: "#6E1F2C" },
            { label: "Unpublished", value: totalBooks - statusCount("published") - statusCount("draft") - statusCount("suspended"), color: "#171A2B" },
          ]}
        />
        <BarChart
          title="Paid orders, last 7 days"
          note="Test and live payments together."
          data={ordersByDay.map((d) => ({ label: d.label, value: d.n }))}
        />
        <LineChart
          title="New members, last 14 days"
          note="Sign-ups per day."
          data={usersByDay.map((d) => ({ label: d.label, value: d.n }))}
        />
        {genreRows.length > 0 && (
          <BarChart
            title="Books by shelf"
            note="The top genres in the catalogue."
            color="#6E1F2C"
            data={genreRows.map((g) => ({ label: g.genre.length > 9 ? g.genre.slice(0, 8) + "…" : g.genre, value: g.n }))}
          />
        )}
      </div>

      <div className="adm-card">
        <h2>Recent admin actions</h2>
        {auditRows.length === 0 ? (
          <p className="adm-muted">Nothing logged yet. Every sign-in, take-down and report decision lands here.</p>
        ) : (
          <div className="adm-table-wrap" style={{ marginTop: 4 }}>
            <table>
              <thead>
                <tr><th>Action</th><th>By</th><th>Target</th><th>When</th></tr>
              </thead>
              <tbody>
                {auditRows.map((a, i) => (
                  <tr key={i}>
                    <td><b>{a.action}</b></td>
                    <td>{a.admin_name || "System"}</td>
                    <td className="adm-muted">{a.target_type ? `${a.target_type} · ${a.target_id.slice(0, 8)}` : "—"}</td>
                    <td className="adm-muted" title={humanDate(a.created_at)}>{relativeTime(a.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p style={{ marginTop: 12 }}>
          <Link href="/admin/audit" className="adm-btn">Open the full audit log</Link>
        </p>
      </div>
    </>
  );
}
