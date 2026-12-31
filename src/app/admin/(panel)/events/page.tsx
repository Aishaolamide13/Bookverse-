import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { humanDate } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Events" };

export default async function AdminEventsPage() {
  await requireAdmin();
  const rows = await query<{
    id: string; title: string; starts_at: string; location: string; created_at: string; club_name: string | null; rsvps: number;
  }>(
    `select e.id, e.title, e.starts_at, e.location, e.created_at, c.name as club_name,
       (select count(*)::int from club_event_rsvps r where r.event_id = e.id) as rsvps
     from club_events e left join clubs c on c.id = e.club_id
     order by e.starts_at desc limit 80`,
  ).catch(() => []);
  const now = Date.now();

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Community</span>
          <h1>Events</h1>
          <p>Readings, launches and club meetings. Read only.</p>
        </div>
      </div>
      <div className="adm-table-wrap">
        <table>
          <thead>
            <tr><th>Event</th><th>Club</th><th>Starts</th><th>Place</th><th>RSVPs</th><th>State</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="adm-empty">No events yet.</td></tr>}
            {rows.map((e) => {
              const upcoming = new Date(e.starts_at).getTime() > now;
              return (
                <tr key={e.id}>
                  <td><b>{e.title}</b></td>
                  <td>{e.club_name || "—"}</td>
                  <td>{humanDate(e.starts_at)}</td>
                  <td>{e.location}</td>
                  <td>{e.rsvps}</td>
                  <td>{upcoming ? <span className="adm-pill">Coming up</span> : <span className="adm-pill adm-pill--muted">Past</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
