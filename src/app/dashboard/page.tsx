import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getWallet } from "@/lib/ledger";
import { formatMoney, relativeTime, humanDate } from "@/lib/money";
import { ROLE_INFO } from "@/lib/constants";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { BookCover } from "@/components/BookCover";
import { EmptyState } from "@/components/Ui";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [wallet, books, continueReading, notifications, proposals, serviceOrders, unread] = await Promise.all([
    getWallet(user.id).catch(() => ({ available: 0, pending: 0, lifetime: 0, testFunds: true, testOnly: true })),
    query<{ id: string; title: string; slug: string; status: string; cover_file_id: string | null; sales: number }>(
      `select b.id, b.title, b.slug, b.status, b.cover_file_id,
        (select count(*) from orders o where o.book_id = b.id and o.status = 'paid')::int as sales
       from books b where b.author_id = $1 order by b.updated_at desc limit 4`,
      [user.id],
    ).catch(() => []),
    query<{ id: string; title: string; slug: string; cover_file_id: string | null; percent: number; author_name: string }>(
      `select b.id, b.title, b.slug, b.cover_file_id, rp.percent, coalesce(u.pen_name, u.name) as author_name
       from reading_progress rp join books b on b.id = rp.book_id join users u on u.id = b.author_id
       where rp.user_id = $1 order by rp.updated_at desc limit 3`,
      [user.id],
    ).catch(() => []),
    query<{ id: string; title: string; body: string; kind: string; href: string; created_at: string; read_at: string | null }>(
      "select id, title, body, kind, href, created_at, read_at from notifications where user_id = $1 order by created_at desc limit 4",
      [user.id],
    ).catch(() => []),
    query<{ id: string; title: string; client_name: string; amount_kobo: number; status: string; created_at: string }>(
      `select p.id, l.title, coalesce(u.pen_name, u.name) as client_name, p.amount_kobo, p.status, p.created_at
       from proposals p join service_listings l on l.id = p.listing_id join users u on u.id = p.client_id
       where p.provider_id = $1 order by p.created_at desc limit 3`,
      [user.id],
    ).catch(() => []),
    query<{ id: string; title: string; status: string; amount_kobo: number; other_name: string }>(
      `select so.id, so.title, so.status, so.amount_kobo,
         coalesce(case when so.client_id = $1 then (select coalesce(pen_name,name) from users where id = so.provider_id) else (select coalesce(pen_name,name) from users where id = so.client_id) end, 'Member') as other_name
       from service_orders so where so.client_id = $1 or so.provider_id = $1 order by so.updated_at desc limit 3`,
      [user.id],
    ).catch(() => []),
    query<{ n: number }>("select count(*)::int as n from notifications where user_id = $1 and read_at is null", [user.id]).catch(() => [{ n: 0 }]),
  ]);

  const isAuthor = books.length > 0 || user.roles.includes("author");
  const firstName = user.name.split(" ")[0];
  const roles = user.roles.length ? user.roles : [user.primary_role];

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </div>
          <h1>Welcome back, {firstName}.</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            {unread[0]?.n ? `${unread[0].n} new ${unread[0].n === 1 ? "notification" : "notifications"}. ` : "Everything is calm. "}
            Your shelf, drafts and messages are waiting.
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link href="/dashboard/studio" className="btn btn-ghost btn-sm"><Icon name="studio" size={14} /> Studio</Link>
          <Link href="/dashboard/books/new" className="btn btn-sm"><Icon name="plus" size={15} /> New book</Link>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1.35fr) minmax(280px,0.65fr)", gap: 18, alignItems: "start" }}>
        <div className="stack" style={{ gap: 18 }}>
          <div className="grid grid-3" style={{ gap: 12 }}>
            <div className="card stat">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="tiny muted">Test earnings</span>
                <Icon name="wallet" size={15} />
              </div>
              <b>{formatMoney(wallet.available)}</b>
              <span>Available · test funds</span>
            </div>
            <div className="card stat">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="tiny muted">Books</span>
                <Icon name="book" size={15} />
              </div>
              <b>{books.length}</b>
              <span>{books.filter((b) => b.status === "published").length} published</span>
            </div>
            <div className="card stat">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className="tiny muted">Sales</span>
                <Icon name="trend" size={15} />
              </div>
              <b>{books.reduce((s, b) => s + b.sales, 0)}</b>
              <span>Paid copies</span>
            </div>
          </div>

          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: 22 }}>Your desk</h2>
              <Link href="/dashboard/books" className="small" style={{ color: "var(--clay)", fontWeight: 600 }}>All books →</Link>
            </div>
            {books.length === 0 ? (
              <div className="soft" style={{ padding: 18, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
                <Mascot size={54} mood="wave" />
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div className="serif" style={{ fontSize: 20 }}>Your first book starts here.</div>
                  <p className="small muted">Cover, manuscript, a sample chapter. That is enough for today.</p>
                </div>
                <Link href="/dashboard/books/new" className="btn btn-sm">Start a book</Link>
              </div>
            ) : (
              <div className="stack">
                {books.map((book) => (
                  <div key={book.id} className="list-row">
                    <BookCover book={book} size="xs" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link href={`/dashboard/books/${book.id}`} style={{ fontWeight: 600, fontSize: 14 }}>{book.title}</Link>
                      <div className="tiny muted">{book.sales} sales · <span style={{ textTransform: "capitalize" }}>{book.status}</span></div>
                    </div>
                    {book.status === "published" ? <span className="tag tag-good">Live</span> : <span className="tag tag-plain">{book.status}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {continueReading.length > 0 && (
            <div className="card card-pad">
              <div className="spread" style={{ marginBottom: 12 }}>
                <h2 style={{ fontSize: 22 }}>Continue reading</h2>
                <Link href="/dashboard/library" className="small" style={{ color: "var(--clay)", fontWeight: 600 }}>Library →</Link>
              </div>
              <div className="stack">
                {continueReading.map((item) => (
                  <Link key={item.id} href={`/read/${item.id}`} className="list-row">
                    <BookCover book={item} size="xs" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{item.title}</div>
                      <div className="tiny muted">{item.author_name}</div>
                      <div className="meter" style={{ marginTop: 7, maxWidth: 240 }}><span style={{ width: `${item.percent}%` }} /></div>
                    </div>
                    <span className="tiny muted">{item.percent}%</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {(proposals.length > 0 || serviceOrders.length > 0) && (
            <div className="card card-pad">
              <div className="spread" style={{ marginBottom: 12 }}>
                <h2 style={{ fontSize: 22 }}>Marketplace</h2>
                <Link href="/dashboard/marketplace" className="small" style={{ color: "var(--clay)", fontWeight: 600 }}>Open desk →</Link>
              </div>
              <div className="stack">
                {proposals.map((p) => (
                  <div key={p.id} className="list-row">
                    <div className="ledger-icon"><Icon name="pen" size={16} /></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{p.title}</div>
                      <div className="tiny muted">Proposal from {p.client_name} · {formatMoney(p.amount_kobo)}</div>
                    </div>
                    <span className="tag tag-warn">{p.status}</span>
                  </div>
                ))}
                {serviceOrders.map((o) => (
                  <div key={o.id} className="list-row">
                    <div className="ledger-icon"><Icon name="store" size={16} /></div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{o.title}</div>
                      <div className="tiny muted">{o.other_name} · {formatMoney(o.amount_kobo)}</div>
                    </div>
                    <span className="tag">{o.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="stack" style={{ gap: 18 }}>
          <div className="card card-pad" style={{ background: "linear-gradient(160deg,#fffbf4,#f7e9d5)" }}>
            <div className="row" style={{ gap: 12, marginBottom: 10 }}>
              <Mascot size={58} mood="happy" />
              <div>
                <div className="eyebrow">Mimo says</div>
                <div className="serif" style={{ fontSize: 19 }}>One small next step.</div>
              </div>
            </div>
            <p className="small muted" style={{ lineHeight: 1.6 }}>
              {isAuthor
                ? "A sample chapter sells more books than a perfect cover. Paste one honest page today, then share the link."
                : "Add three books to your reading list. A shelf is a plan for the evenings ahead."}
            </p>
            <Link href={isAuthor ? "/dashboard/chat" : "/discover"} className="btn btn-sm btn-block" style={{ marginTop: 12 }}>
              {isAuthor ? "Ask Mimo for a hook" : "Find your next book"}
            </Link>
          </div>

          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 8 }}>
              <h2 style={{ fontSize: 20 }}>Notifications</h2>
              <Link href="/dashboard/notifications" className="tiny" style={{ color: "var(--clay)" }}>All</Link>
            </div>
            {notifications.length === 0 ? (
              <p className="small muted">Nothing new. We only ping you for real things.</p>
            ) : (
              <div className="stack" style={{ gap: 10 }}>
                {notifications.map((n) => (
                  <Link key={n.id} href={n.href || "/dashboard/notifications"} className="row" style={{ gap: 9, alignItems: "flex-start" }}>
                    <span style={{ width: 7, height: 7, borderRadius: 9, background: n.read_at ? "#d8c6ae" : "var(--clay)", marginTop: 6, flex: "none" }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{n.title}</div>
                      <div className="tiny muted">{n.body || relativeTime(n.created_at)}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="card card-pad">
            <div className="eyebrow" style={{ marginBottom: 10 }}>Your roles</div>
            <div className="row wrap" style={{ gap: 7 }}>
              {roles.map((role) => (
                <span key={role} className="tag">{ROLE_INFO[role]?.emoji} {ROLE_INFO[role]?.label ?? role}</span>
              ))}
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              {roles.length === 1 ? "Add another role in your profile to unlock more of the desk." : "Your dashboard adapts to the work you do."}
            </p>
            <Link href="/dashboard/profile" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: 10 }}>Manage roles</Link>
          </div>

          <div className="card card-pad">
            <div className="eyebrow" style={{ marginBottom: 8 }}>Quick links</div>
            <div className="stack" style={{ gap: 8 }}>
              {[
                { href: "/dashboard/studio/planner", label: "Plan a book campaign", icon: "calendar" as const },
                { href: "/clubs", label: "Find a reading club", icon: "users" as const },
                { href: "/services", label: "Hire a book professional", icon: "store" as const },
                { href: "/dashboard/wallet", label: "Audit your ledger", icon: "wallet" as const },
              ].map((link) => (
                <Link key={link.href} href={link.href} className="row small" style={{ gap: 9, color: "#5c4735" }}>
                  <Icon name={link.icon} size={15} /> {link.label} <Icon name="chevron" size={13} style={{ marginLeft: "auto", opacity: 0.5 }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {books.length === 0 && continueReading.length === 0 && (
        <div style={{ marginTop: 18 }}>
          <EmptyState
            title="A quiet first day is normal."
            body="Browse the shelf or open Mimo to shape an idea. Both take less than five minutes."
            action={
              <div className="row" style={{ justifyContent: "center", gap: 8 }}>
                <Link href="/discover" className="btn">Browse books</Link>
                <Link href="/dashboard/chat" className="btn btn-ghost">Open Mimo</Link>
              </div>
            }
          />
        </div>
      )}

      <p className="tiny muted" style={{ marginTop: 24 }}>
        Member since {humanDate(user.created_at)} · Wallet balances in this beta are test funds, not withdrawable.
      </p>
    </>
  );
}
