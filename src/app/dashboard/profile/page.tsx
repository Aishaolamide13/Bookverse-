import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { ProfileForm } from "./ProfileForm";
import { humanDate, formatMoney } from "@/lib/money";
import { Avatar } from "@/components/Ui";
import { Icon } from "@/components/Icon";
import { ROLE_INFO } from "@/lib/constants";
import { getWallet } from "@/lib/ledger";

export const metadata = { title: "Profile & roles" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [wallet, stats, saved] = await Promise.all([
    getWallet(user.id).catch(() => ({ available: 0, pending: 0, lifetime: 0, testFunds: true, testOnly: true })),
    query<{ books: number; published: number; sales: number; saved: number; reviews: number; clubs: number }>(
      `select
         (select count(*) from books where author_id = $1)::int as books,
         (select count(*) from books where author_id = $1 and status = 'published')::int as published,
         (select count(*) from orders o join books b on b.id = o.book_id where b.author_id = $1 and o.status = 'paid')::int as sales,
         (select count(*) from reading_list where user_id = $1)::int as saved,
         (select count(*) from reviews where user_id = $1)::int as reviews,
         (select count(*) from club_members where user_id = $1)::int as clubs`,
      [user.id],
    ).catch(() => []),
    query<{ in_progress: number }>(
      "select count(*)::int as in_progress from reading_progress where user_id = $1 and percent > 0 and percent < 100",
      [user.id],
    ).catch(() => []),
  ]);
  const s = stats[0] ?? { books: 0, published: 0, sales: 0, saved: 0, reviews: 0, clubs: 0 };
  const inProgress = saved[0]?.in_progress ?? 0;
  const roles = user.roles?.length ? user.roles : [user.primary_role];

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Your seat</div>
          <h1>Your full profile</h1>
          <p className="muted" style={{ marginTop: 6 }}>Everything on your account, in one place. Edit any part below.</p>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <Link href="/dashboard/settings" className="btn btn-ghost btn-sm"><Icon name="eye" size={14} /> Colours &amp; fonts</Link>
        </div>
      </div>

      <section className="card profile-summary" style={{ marginBottom: 20 }}>
        <div className="profile-summary-head">
          <Avatar name={user.pen_name || user.name} size={78} src={user.avatar_file_id ? `/api/files/${user.avatar_file_id}` : null} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2 className="serif" style={{ fontSize: 28, lineHeight: 1.1 }}>{user.name}</h2>
            {user.pen_name && <div className="muted small">Writes as <b>{user.pen_name}</b></div>}
            <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
              {roles.map((role) => (
                <span key={role} className="tag">{ROLE_INFO[role]?.emoji} {ROLE_INFO[role]?.label ?? role}</span>
              ))}
              {user.primary_role && <span className="tag tag-plain">Main role: {ROLE_INFO[user.primary_role]?.label ?? user.primary_role}</span>}
            </div>
          </div>
          <div className="profile-email">
            <span className="eyebrow">Email</span>
            <b className="small" style={{ overflowWrap: "anywhere" }}>{user.email}</b>
            {user.email_verified === false ? (
              <span className="tag tag-warn"><Icon name="mail" size={12} /> Not confirmed yet</span>
            ) : (
              <span className="tag tag-good"><Icon name="check" size={12} /> Confirmed</span>
            )}
          </div>
        </div>

        <dl className="profile-grid">
          <div>
            <dt>Member since</dt>
            <dd>{humanDate(user.created_at)}</dd>
          </div>
          <div>
            <dt>City</dt>
            <dd>{user.city || <span className="muted">Not added yet</span>}</dd>
          </div>
          <div>
            <dt>Website</dt>
            <dd>
              {user.website ? (
                <a href={user.website} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline", overflowWrap: "anywhere" }}>{user.website}</a>
              ) : (
                <span className="muted">Not added yet</span>
              )}
            </dd>
          </div>
          <div>
            <dt>Bio</dt>
            <dd style={{ whiteSpace: "pre-wrap" }}>{user.bio || <span className="muted">No bio yet. Add a few lines below so readers know you.</span>}</dd>
          </div>
        </dl>

        <div className="profile-stats">
          {s.books > 0 && (
            <div><b>{s.books}</b><span>{s.published} published {s.books === 1 ? "book" : "books"}</span></div>
          )}
          {s.sales > 0 && (
            <div><b>{s.sales}</b><span>paid {s.sales === 1 ? "sale" : "sales"}</span></div>
          )}
          {wallet.lifetime > 0 && (
            <div><b>{formatMoney(wallet.lifetime)}</b><span>lifetime earnings (demo funds)</span></div>
          )}
          <div><b>{s.saved}</b><span>saved {s.saved === 1 ? "book" : "books"}</span></div>
          <div><b>{inProgress}</b><span>in progress</span></div>
          <div><b>{s.reviews}</b><span>{s.reviews === 1 ? "review" : "reviews"} written</span></div>
          <div><b>{s.clubs}</b><span>reading {s.clubs === 1 ? "club" : "clubs"}</span></div>
        </div>
      </section>

      <ProfileForm user={user} />
    </>
  );
}
