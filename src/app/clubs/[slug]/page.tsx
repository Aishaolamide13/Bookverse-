import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Icon } from "@/components/Icon";
import { Avatar, EmptyState } from "@/components/Ui";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { relativeTime } from "@/lib/money";
import { ClubPostComposer, JoinClubButton, RsvpButton } from "@/components/ClubInteractions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows = await query<{ name: string }>("select name from clubs where slug = $1", [slug]).catch(() => []);
  return { title: rows[0]?.name ?? "Reading club" };
}

export default async function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const clubs = await query<{ id: string; name: string; slug: string; description: string; city: string; is_virtual: boolean; owner_id: string | null }>(
    "select id, name, slug, description, city, is_virtual, owner_id from clubs where slug = $1",
    [slug],
  );
  const club = clubs[0];
  if (!club) notFound();

  const membership = user
    ? await query("select 1 from club_members where club_id = $1 and user_id = $2", [club.id, user.id])
    : [];
  const joined = membership.length > 0;

  const [members, posts, events] = await Promise.all([
    query<{ user_id: string; name: string; avatar_file_id: string | null; primary_role: string }>(
      `select m.user_id, coalesce(u.pen_name, u.name) as name, u.avatar_file_id, u.primary_role
       from club_members m join users u on u.id = m.user_id where m.club_id = $1 order by m.joined_at limit 24`,
      [club.id],
    ),
    // Club conversation is member-only. It is never fetched for guests or non-members.
    joined
      ? query<{ id: string; body: string; created_at: string; name: string; avatar_file_id: string | null }>(
          `select p.id, p.body, p.created_at, coalesce(u.pen_name, u.name) as name, u.avatar_file_id
           from club_posts p join users u on u.id = p.user_id where p.club_id = $1 order by p.created_at desc limit 30`,
          [club.id],
        )
      : Promise.resolve([]),
    query<{ id: string; title: string; description: string; starts_at: string; location: string; going: number; is_going: boolean }>(
      `select e.id, e.title, e.description, e.starts_at, e.location,
         (select count(*) from club_event_rsvps r where r.event_id = e.id)::int as going,
         exists(select 1 from club_event_rsvps r where r.event_id = e.id and r.user_id = $2) as is_going
       from club_events e where e.club_id = $1 order by e.starts_at asc`,
      [club.id, user?.id ?? "00000000-0000-0000-0000-000000000000"],
    ),
  ]);

  return (
    <>
      <SiteHeader />
      <main className="page" style={{ padding: "36px 0 80px" }}>
        <Link href="/clubs" className="row small muted" style={{ gap: 6, marginBottom: 18 }}>
          <Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} /> All reading clubs
        </Link>

        <div className="card card-lg" style={{ background: "linear-gradient(150deg,#fffbf4,#f3e5d1)", marginBottom: 24 }}>
          <div className="spread wrap" style={{ alignItems: "flex-start", gap: 20 }}>
            <div style={{ maxWidth: 640 }}>
              <div className="row wrap" style={{ gap: 8, marginBottom: 12 }}>
                <span className="tag"><Icon name="users" size={12} /> {members.length} members</span>
                <span className="tag tag-plain"><Icon name="pin" size={12} /> {club.is_virtual ? "Online + meet-ups" : club.city}</span>
                {club.city && <span className="tag tag-plain">{club.city}</span>}
              </div>
              <h1 style={{ fontSize: "clamp(32px,4vw,46px)" }}>{club.name}</h1>
              <p className="lead" style={{ marginTop: 12, fontSize: 16 }}>{club.description}</p>
            </div>
            <JoinClubButton clubId={club.id} initialJoined={joined} signedIn={Boolean(user)} />
          </div>
        </div>

        <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.35fr) minmax(280px,0.65fr)", gap: 22, alignItems: "start" }}>
          <div className="stack" style={{ gap: 20 }}>
            <div className="card card-pad" id="events">
              <h2 style={{ fontSize: 23, marginBottom: 12 }}>Events</h2>
              {events.length === 0 ? (
                <p className="small muted">No events scheduled yet. Join the club and start one in the conversation.</p>
              ) : (
                <div className="stack" style={{ gap: 12 }}>
                  {events.map((event) => {
                    const date = new Date(event.starts_at);
                    return (
                      <div key={event.id} className="soft" style={{ padding: 16, display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
                        <div style={{ textAlign: "center", minWidth: 58, background: "#fffdf8", border: "1px solid var(--line)", borderRadius: 14, padding: "8px 10px" }}>
                          <div className="tiny" style={{ color: "var(--clay)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                            {date.toLocaleDateString("en-GB", { month: "short" })}
                          </div>
                          <div className="serif" style={{ fontSize: 26, lineHeight: 1 }}>{date.getDate()}</div>
                          <div className="tiny muted">{date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</div>
                        </div>
                        <div style={{ flex: 1, minWidth: 200 }}>
                          <div className="serif" style={{ fontSize: 20 }}>{event.title}</div>
                          <p className="small muted" style={{ marginTop: 4 }}>{event.description}</p>
                          <div className="tiny muted" style={{ marginTop: 8 }}><Icon name="pin" size={12} /> {event.location} · {event.going} going</div>
                        </div>
                        <RsvpButton eventId={event.id} initialGoing={event.is_going} signedIn={Boolean(user)} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card card-pad">
              <h2 style={{ fontSize: 23, marginBottom: 12 }}>The conversation</h2>
              {!joined ? (
                <div className="notice">
                  <Icon name="lock" size={16} />
                  <div>
                    <b>Members only.</b> Join the club to read the conversation and post your own notes.
                    {!user && <> <Link href={`/login?next=/clubs/${club.slug}`} style={{ fontWeight: 700, textDecoration: "underline" }}>Sign in</Link> first.</>}
                  </div>
                </div>
              ) : null}
              {joined && <ClubPostComposer clubId={club.id} canPost signedIn={Boolean(user)} />}
              <div className="stack" style={{ gap: 14, marginTop: 20 }}>
                {!joined ? null : posts.length === 0 ? (
                  <EmptyState title="No posts yet." body="Be the first to start a thread: a current read, a line you loved, a question." mood="idle" />
                ) : (
                  posts.map((post) => (
                    <div key={post.id} className="row" style={{ alignItems: "flex-start", gap: 12, borderTop: "1px solid #f0e5d6", paddingTop: 14 }}>
                      <Avatar name={post.name} size={34} src={post.avatar_file_id ? `/api/files/${post.avatar_file_id}` : null} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="spread" style={{ alignItems: "baseline" }}>
                          <span style={{ fontWeight: 600, fontSize: 13.5 }}>{post.name}</span>
                          <span className="tiny muted">{relativeTime(post.created_at)}</span>
                        </div>
                        <p style={{ fontSize: 14.5, color: "#4a3a2d", whiteSpace: "pre-wrap", marginTop: 3 }}>{post.body}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <aside className="stack" style={{ gap: 18, position: "sticky", top: 92 }}>
            <div className="card card-pad">
              <h3 style={{ fontSize: 19, marginBottom: 12 }}>Members</h3>
              {members.length === 0 ? (
                <p className="small muted">No members yet. Be the first.</p>
              ) : (
                <div className="row wrap" style={{ gap: 8 }}>
                  {members.map((m) => (
                    <span key={m.user_id} title={`${m.name} · ${m.primary_role}`}>
                      <Avatar name={m.name} size={36} src={m.avatar_file_id ? `/api/files/${m.avatar_file_id}` : null} />
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="soft" style={{ padding: 16 }}>
              <div className="row" style={{ gap: 7, marginBottom: 6 }}><Icon name="sparkles" size={15} /> <b className="small">Club etiquette</b></div>
              <p className="tiny muted">No spoilers without a warning. Credit every quote. Disagree with the idea, never the person.</p>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
