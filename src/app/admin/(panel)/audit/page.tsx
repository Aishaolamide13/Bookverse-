import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { humanDate } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Audit log" };

export default async function AdminAuditPage() {
  await requireAdmin();
  const rows = await query<{
    id: string; action: string; target_type: string; target_id: string; detail: Record<string, unknown>; created_at: string; admin_name: string | null;
  }>(
    `select a.id, a.action, a.target_type, a.target_id, a.detail, a.created_at, coalesce(u.pen_name, u.name) as admin_name
     from admin_audit_log a left join users u on u.id = a.admin_id
     order by a.created_at desc limit 150`,
  ).catch(() => []);

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">System</span>
          <h1>Audit log</h1>
          <p>Every admin sign-in, sign-out, two-step setup, book take-down, restore and report decision. Entries are only added, never edited.</p>
        </div>
      </div>
      <div className="adm-table-wrap">
        <table>
          <thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="adm-empty">No admin actions logged yet.</td></tr>}
            {rows.map((a) => (
              <tr key={a.id}>
                <td className="adm-muted">{humanDate(a.created_at)}</td>
                <td>{a.admin_name || "System"}</td>
                <td><b>{a.action}</b></td>
                <td className="adm-muted">{a.target_type ? `${a.target_type} · ${a.target_id}` : "—"}</td>
                <td className="adm-muted" style={{ fontFamily: "monospace", fontSize: 11.5, maxWidth: 280, overflowWrap: "anywhere" }}>
                  {a.detail && Object.keys(a.detail).length ? JSON.stringify(a.detail) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
