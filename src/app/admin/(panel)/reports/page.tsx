import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { humanDate } from "@/lib/money";
import { ReportDecision } from "../AdminActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Reports" };

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status = "open" } = await searchParams;
  const filter = ["open", "resolved", "dismissed", "all"].includes(status) ? status : "open";
  const rows = await query<{
    id: string; target_type: string; target_id: string; reason: string; note: string; status: string;
    created_at: string; reporter_name: string | null; resolved_name: string | null; resolved_at: string | null;
  }>(
    `select r.id, r.target_type, r.target_id, r.reason, r.note, r.status, r.created_at, r.resolved_at,
       coalesce(ru.pen_name, ru.name) as reporter_name, coalesce(su.pen_name, su.name) as resolved_name
     from reports r
     left join users ru on ru.id = r.reporter_id
     left join users su on su.id = r.resolved_by
     where ($1 = 'all' or r.status = $1)
     order by r.created_at desc limit 80`,
    [filter],
  ).catch(() => []);

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Trust and safety</span>
          <h1>Reports</h1>
          <p>Reader reports about books, reviews, people, club posts and services. Nothing is deleted here: a report is marked resolved or dismissed, and the decision is logged.</p>
        </div>
      </div>
      <div className="adm-tabs">
        {["open", "resolved", "dismissed", "all"].map((s) => (
          <Link key={s} href={`/admin/reports?status=${s}`} className={filter === s ? "on" : ""}>
            {s[0].toUpperCase() + s.slice(1)}
          </Link>
        ))}
      </div>
      <div className="adm-table-wrap">
        <table>
          <thead>
            <tr><th>Reported</th><th>Reason</th><th>By</th><th>When</th><th>Status</th><th>Decision</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="adm-empty">No reports in this filter.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <b>{r.target_type}</b>
                  <div className="adm-muted" style={{ fontFamily: "monospace" }}>{r.target_id.slice(0, 8)}</div>
                </td>
                <td>
                  {r.reason}
                  {r.note && <div className="adm-muted">{r.note}</div>}
                </td>
                <td>{r.reporter_name || "—"}</td>
                <td className="adm-muted">{humanDate(r.created_at)}</td>
                <td>
                  {r.status === "open" && <span className="adm-pill adm-pill--gold">Open</span>}
                  {r.status === "resolved" && <span className="adm-pill">Resolved</span>}
                  {r.status === "dismissed" && <span className="adm-pill adm-pill--muted">Dismissed</span>}
                  {r.resolved_name && <div className="adm-muted">by {r.resolved_name}</div>}
                </td>
                <td><ReportDecision reportId={r.id} status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
