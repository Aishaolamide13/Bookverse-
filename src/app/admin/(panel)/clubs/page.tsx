import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { humanDate } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Reading clubs" };

export default async function AdminClubsPage() {
  await requireAdmin();
  const rows = await query<{
    id: string; name: string; slug: string; city: string; is_virtual: boolean; created_at: string; owner_name: string | null;
    members: number; posts: number; events: number; upcoming: number;
  }>(
    `select c.id, c.name, c.slug, c.city, c.is_virtual, c.created_at,
       coalesce(u.pen_name, u.name) as owner_name,
       (select count(*)::int from club_members m where m.club_id = c.id) as members,
       (select count(*)::int from club_posts p where p.club_id = c.id) as posts,
       (select count(*)::int from club_events e where e.club_id = c.id) as events,
       (select count(*)::int from club_events e where e.club_id = c.id and e.starts_at > now()) as upcoming
     from clubs c left join users u on u.id = c.owner_id
     order by c.created_at desc limit 60`,
  ).catch(() => []);

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Community</span>
          <h1>Reading clubs</h1>
          <p>Rooms run by readers and authors. This view is read only.</p>
        </div>
      </div>
      <div className="adm-table-wrap">
        <table>
          <thead>
            <tr><th>Club</th><th>Owner</th><th>Place</th><th>Members</th><th>Posts</th><th>Events</th><th>Started</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="adm-empty">No clubs yet.</td></tr>}
            {rows.map((c) => (
              <tr key={c.id}>
                <td><b>{c.name}</b><div className="adm-muted">/clubs/{c.slug}</div></td>
                <td>{c.owner_name || "—"}</td>
                <td>{c.is_virtual ? "Online" : c.city || "—"}{c.city && c.is_virtual ? ` · ${c.city}` : ""}</td>
                <td>{c.members}</td>
                <td>{c.posts}</td>
                <td>{c.events}{c.upcoming ? ` (${c.upcoming} coming up)` : ""}</td>
                <td className="adm-muted">{humanDate(c.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 14 }}>
        <Link href="/admin/events" className="adm-btn">See all events</Link>
      </p>
    </>
  );
}
