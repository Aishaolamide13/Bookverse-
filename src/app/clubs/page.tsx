import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { SectionHead } from "@/components/Ui";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { listClubs } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reading clubs & events" };

export default async function ClubsPage() {
  let clubs: Awaited<ReturnType<typeof listClubs>> = [];
  try {
    clubs = await listClubs();
  } catch {
    clubs = [];
  }
  const upcoming = await (async () => {
    try {
      const { query } = await import("@/lib/db");
      return await query<{ id: string; title: string; starts_at: string; location: string; club_name: string; club_slug: string; going: number }>(
        `select e.id, e.title, e.starts_at, e.location, c.name as club_name, c.slug as club_slug,
           (select count(*) from club_event_rsvps r where r.event_id = e.id)::int as going
         from club_events e join clubs c on c.id = e.club_id
         where e.starts_at > now() order by e.starts_at asc limit 6`,
      );
    } catch {
      return [];
    }
  })();

  return (
    <>
      <SiteHeader />
      <main className="page" style={{ padding: "44px 0 80px" }}>
        <SectionHead
          eyebrow="Reading communities"
          title="Reading is better with a table."
          body="Join a club, RSVP to a reading or meet-up, and talk about books with people who take stories seriously."
        />

        {upcoming.length > 0 && (
          <div className="card card-lg" style={{ marginBottom: 30, background: "linear-gradient(150deg,#3b2a1e,#5d4230)", color: "#fbf4e7", borderColor: "#3b2a1e" }}>
            <div className="spread wrap" style={{ marginBottom: 16 }}>
              <div>
                <div className="eyebrow" style={{ color: "#d9b98c", marginBottom: 6 }}>Coming up</div>
                <h2 style={{ color: "#fbf4e7", fontSize: 30 }}>Events on the calendar</h2>
              </div>
              <Mascot size={60} mood="happy" />
            </div>
            <div className="grid grid-3" style={{ gap: 12 }}>
              {upcoming.map((event) => (
                <Link key={event.id} href={`/clubs/${event.club_slug}#events`} className="card card-pad card-hover" style={{ background: "rgba(255,251,244,0.08)", borderColor: "rgba(255,255,255,0.14)", color: "#fbf4e7" }}>
                  <div className="tiny" style={{ color: "#e0be8c", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                    {new Date(event.starts_at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} · {new Date(event.starts_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                  <div className="serif" style={{ fontSize: 21, marginTop: 8, lineHeight: 1.2 }}>{event.title}</div>
                  <div className="tiny" style={{ color: "#d9c7b0", marginTop: 8 }}><Icon name="pin" size={12} /> {event.location} · {event.going} going</div>
                  <div className="tiny" style={{ color: "#e0be8c", marginTop: 8 }}>{event.club_name}</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {clubs.length === 0 ? (
          <div className="empty"><Mascot size={60} mood="think" /><h3 style={{ marginTop: 10 }}>Clubs are opening soon.</h3></div>
        ) : (
          <div className="grid grid-2" style={{ gap: 20 }}>
            {clubs.map((club) => (
              <Link key={club.id} href={`/clubs/${club.slug}`} className="card card-lg card-hover stack" style={{ gap: 12 }}>
                <div className="spread" style={{ alignItems: "flex-start" }}>
                  <div className="ledger-icon" style={{ width: 48, height: 48, borderRadius: 16 }}><Icon name="users" size={21} /></div>
                  <div className="row" style={{ gap: 6 }}>
                    <span className="tag tag-plain">{club.is_virtual ? "Online" : club.city}</span>
                    <span className="tag">{club.members} members</span>
                  </div>
                </div>
                <div>
                  <h2 style={{ fontSize: 27 }}>{club.name}</h2>
                  <p className="muted small" style={{ marginTop: 7 }}>{club.description}</p>
                </div>
                <div className="row small" style={{ gap: 14, color: "var(--bark)", marginTop: "auto" }}>
                  <span className="row" style={{ gap: 5 }}><Icon name="calendar" size={14} /> {club.events} {club.events === 1 ? "event" : "events"}</span>
                  <span className="row" style={{ gap: 5 }}><Icon name="pin" size={14} /> {club.city || "Everywhere"}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
