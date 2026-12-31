import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { humanDate } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Users" };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const { q = "" } = await searchParams;
  const term = q.trim().toLowerCase();
  const rows = await query<{
    id: string; name: string; pen_name: string | null; email: string; roles: string[]; primary_role: string;
    email_verified: boolean; is_admin: boolean; city: string; created_at: string; books: number;
  }>(
    `select u.id, u.name, u.pen_name, u.email, u.roles, u.primary_role, u.email_verified, u.is_admin, u.city, u.created_at,
       (select count(*)::int from books b where b.author_id = u.id) as books
     from users u
     where ($1 = '' or lower(u.name) like '%' || $1 || '%' or lower(u.email) like '%' || $1 || '%' or lower(coalesce(u.pen_name,'')) like '%' || $1 || '%')
     order by u.created_at desc limit 60`,
    [term],
  ).catch(() => []);

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">People</span>
          <h1>Users</h1>
          <p>Admin rights are given on the server only, with SQL or <code>scripts/grant-admin.ts</code>. Nothing on this page can make someone an admin.</p>
        </div>
      </div>
      <form className="adm-search" action="/admin/users">
        <input name="q" defaultValue={q} placeholder="Search name, pen name or email" aria-label="Search users" />
        <button className="adm-btn" type="submit">Search</button>
      </form>
      <div className="adm-table-wrap">
        <table>
          <thead>
            <tr><th>Person</th><th>Roles</th><th>Books</th><th>Email</th><th>Joined</th><th>Access</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="adm-empty">No users match that search.</td></tr>}
            {rows.map((u) => (
              <tr key={u.id}>
                <td>
                  <b>{u.pen_name || u.name}</b>
                  <div className="adm-muted">{u.email}{u.city ? ` · ${u.city}` : ""}</div>
                </td>
                <td>{(u.roles || []).join(", ")}</td>
                <td>{u.books}</td>
                <td>{u.email_verified ? <span className="adm-pill">Confirmed</span> : <span className="adm-pill adm-pill--ox">Not confirmed</span>}</td>
                <td className="adm-muted">{humanDate(u.created_at)}</td>
                <td>{u.is_admin ? <span className="adm-pill adm-pill--gold">Admin</span> : <span className="adm-pill adm-pill--muted">Member</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
