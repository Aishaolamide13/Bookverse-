import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getWallet } from "@/lib/ledger";
import { formatMoney, relativeTime, humanDate } from "@/lib/money";
import { ROLE_INFO } from "@/lib/constants";
import { Icon } from "@/components/Icon";
import { BookCover } from "@/components/BookCover";
import { PictureScroll, Torn } from "@/components/AfterHours";
import { ROOM_SCROLL, PICTURES } from "@/lib/art";
import { SignOutButton } from "@/components/SignOutButton";
import { MimoSignal } from "@/components/mimo/MimoSignal";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [wallet, books, continueReading, notifications, proposals, serviceOrders, unread, savedCount, salesTotalRows] = await Promise.all([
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
    query<{ n: number }>("select count(*)::int as n from reading_list where user_id = $1", [user.id]).catch(() => [{ n: 0 }]),
    query<{ n: number }>(
      "select count(*)::int as n from orders o join books b on b.id = o.book_id where b.author_id = $1 and o.status = 'paid'",
      [user.id],
    ).catch(() => [{ n: 0 }]),
  ]);

  // Real contextual reactions from unread notifications. Nothing is invented.
  const totalPaidSales = salesTotalRows[0]?.n ?? 0;
  const unreadNote = notifications.find((n) => !n.read_at);
  let dashEvent: { event: string; once: string } | null = null;
  if (unreadNote) {
    const noteTitle = unreadNote.title.toLowerCase();
    if (unreadNote.kind === "proposal" && noteTitle.includes("proposal")) {
      dashEvent = { event: "new_order", once: `notif:${unreadNote.id}` };
    } else if (unreadNote.kind === "sale" && noteTitle.includes("sale")) {
      dashEvent = { event: totalPaidSales <= 1 ? "first_sale" : "sale", once: `notif:${unreadNote.id}` };
    } else if (noteTitle.includes("order completed")) {
      dashEvent = { event: "order_completed", once: `notif:${unreadNote.id}` };
    } else if (noteTitle.includes("proposal accepted") || noteTitle.includes("new order")) {
      dashEvent = { event: "new_order", once: `notif:${unreadNote.id}` };
    }
  }

  const isAuthor = books.length > 0 || user.roles.includes("author");
  const firstName = user.name.split(" ")[0];
  const roles = user.roles.length ? user.roles : [user.primary_role];
  const sales = books.reduce((s, b) => s + b.sales, 0);
  const newCount = unread[0]?.n ?? 0;
  const roleSet = new Set<string>(roles);
  const hasAny = (list: string[]) => list.some((role) => roleSet.has(role));
  const canCreate = hasAny(["author", "designer", "promoter"]);
  const canSell = hasAny(["author", "editor", "designer", "promoter", "publisher", "reviewer"]);
  const savedBooks = savedCount[0]?.n ?? 0;
  const heroArt = isAuthor ? PICTURES.desk : PICTURES.room;
  const heroPos = isAuthor ? "50% 42%" : "50% 28%";

  return (
    <div className="ah">
      {books.length === 0 && isAuthor && <MimoSignal event="empty_dashboard" once="dashboard-empty" />}
      {dashEvent && unreadNote && <MimoSignal event={dashEvent.event} once={dashEvent.once} />}
      {/* ── HERO ─────────────────────────────────────── */}
      <section className="ah-dash-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroArt.src} alt="" aria-hidden="true" fetchPriority="high" style={{ objectPosition: heroPos }} />
        <div className="ah-dash-hi" style={{ paddingTop: 16 }}>
          <div className="ah-dash-top">
            <Link href="/" className="ah-dash-brand">
              <span className="ah-seal ah-seal--sm ah-seal--gold" aria-hidden="true">B</span> BookVerse
            </Link>
            <div className="ah-dash-actions">
              <Link href="/dashboard/settings" className="ah-dash-iconbtn" aria-label="Colours and fonts">
                <Icon name="eye" size={17} />
              </Link>
              <Link href="/dashboard/notifications" className="ah-dash-iconbtn" aria-label={newCount ? `${newCount} new notifications` : "Notifications"}>
                <Icon name="bell" size={17} />
                {newCount > 0 && <span className="dot" />}
              </Link>
              <Link href="/dashboard/profile" className="ah-seal ah-seal--sm" aria-label="Your profile" style={{ width: 36, height: 36 }}>
                {firstName.slice(0, 1)}
              </Link>
              <SignOutButton />
            </div>
          </div>
        </div>
        <div className="ah-dash-hi" style={{ marginTop: "auto" }}>
          <p style={{ fontFamily: "var(--read)", fontStyle: "italic", fontSize: 15, color: "var(--gold)" }}>
            {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1>
            {isAuthor ? "Good evening, " : "Welcome back, "}
            <em>{firstName}.</em>
          </h1>
        </div>
        <Torn />
      </section>

      <div className="ah-dash-body">
        {/* ── MAIN ACTIONS ───────────────────────────── */}
        <div className="ah-cta-row" data-mimo-tour="start">
          {isAuthor ? (
            <Link href="/dashboard/books/new" className="ah-bm">
              <Icon name="plus" size={17} /> New book
            </Link>
          ) : (
            <Link href="/discover" className="ah-bm">
              Find a book <Icon name="arrow" size={16} />
            </Link>
          )}
          {isAuthor ? (
            <Link href="/dashboard/studio" className="ah-stamp">
              Open the Studio
            </Link>
          ) : canCreate ? (
            <Link href="/dashboard/studio" className="ah-stamp">
              Open the Studio
            </Link>
          ) : (
            <Link href="/dashboard/library" className="ah-stamp">
              My library
            </Link>
          )}
        </div>

        <div className="ah-dash-stats">
          {isAuthor ? (
            <>
              <div className="ah-dash-stat">
                <span>Demo earnings</span>
                <b>{formatMoney(wallet.available)}</b>
                <small>Available · demo funds</small>
              </div>
              <div className="ah-dash-stat">
                <span>Books</span>
                <b>{books.length}</b>
                <small>{books.filter((b) => b.status === "published").length} published</small>
              </div>
              <div className="ah-dash-stat">
                <span>Sales</span>
                <b>{sales}</b>
                <small>Paid copies</small>
              </div>
            </>
          ) : (
            <>
              <div className="ah-dash-stat">
                <span>Saved books</span>
                <b>{savedBooks}</b>
                <small>On your reading list</small>
              </div>
              <div className="ah-dash-stat">
                <span>In progress</span>
                <b>{continueReading.length}</b>
                <small>{continueReading.length === 1 ? "Book open" : "Books open"}</small>
              </div>
              <div className="ah-dash-stat">
                <span>Your role</span>
                <b style={{ fontSize: 17, textTransform: "capitalize" }}>{ROLE_INFO[user.primary_role]?.label ?? user.primary_role}</b>
                <small>{roles.length > 1 ? `${roles.length} roles on your account` : "Change it in your profile"}</small>
              </div>
            </>
          )}
        </div>

        <div className="ah-dash-two">
          <div>
            {/* author: at your desk */}
            {isAuthor && (
              <>
                <div className="ah-sec-head">
                  <h2>At your desk</h2>
                  <Link href="/dashboard/books">All books</Link>
                </div>
                {books.length === 0 ? (
                  <p className="ah-dash-card" style={{ marginTop: 12 }}>
                    Your first book starts here. Cover, manuscript, a sample chapter. That is enough for today.{" "}
                    <Link href="/dashboard/books/new" className="ah-more">Start a book</Link>
                  </p>
                ) : (
                  books.map((book) => (
                    <Link key={book.id} href={`/dashboard/books/${book.id}`} className="ah-desk-row">
                      <BookCover book={book} size="xs" />
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>{book.title}</b>
                        <span>
                          {book.sales} {book.sales === 1 ? "sale" : "sales"} · {book.status}
                        </span>
                      </span>
                      {book.status === "published" ? (
                        <span className="ah-inkstamp">Live</span>
                      ) : (
                        <span className="ah-inkstamp ah-inkstamp--muted">{book.status}</span>
                      )}
                    </Link>
                  ))
                )}
                <Link href="/dashboard/books/new" className="ah-desk-row ah-desk-row--new">
                  <Icon name="plus" size={18} /> Start a new book
                </Link>
              </>
            )}

            {/* continue reading */}
            <div className="ah-sec-head">
              <h2>Continue reading</h2>
              <Link href="/dashboard/library">Library</Link>
            </div>
            {continueReading.length > 0 ? (
              continueReading.map((item) => (
                <Link key={item.id} href={`/read/${item.id}`} className="ah-desk-row">
                  <BookCover book={item} size="xs" />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b>{item.title}</b>
                    <span>{item.author_name} · {item.percent}% read</span>
                    <span className="meter" style={{ marginTop: 7, display: "block" }}>
                      <span style={{ width: `${item.percent}%` }} />
                    </span>
                  </span>
                  <Icon name="chevron" size={16} style={{ opacity: 0.5 }} />
                </Link>
              ))
            ) : (
              <div className="ah-dash-card">
                <h3>Your reading corner is empty</h3>
                <p>
                  There is no book open on your desk yet. The shelf holds free samples, so you can read one page before you decide.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                  <Link href="/discover" className="ah-stamp ah-stamp--ox ah-stamp--sm">Browse the shelf</Link>
                  <Link href="/dashboard/library" className="ah-stamp ah-stamp--sm">My library</Link>
                </div>
              </div>
            )}

            {/* marketplace */}
            {canSell && (proposals.length > 0 || serviceOrders.length > 0) && (
              <>
                <div className="ah-sec-head">
                  <h2>Marketplace</h2>
                  <Link href="/dashboard/marketplace">Open desk</Link>
                </div>
                {proposals.map((p) => (
                  <div key={p.id} className="ah-desk-row">
                    <span className="ah-seal ah-seal--sm" aria-hidden="true"><Icon name="pen" size={13} /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <b>{p.title}</b>
                      <span>Proposal from {p.client_name} · {formatMoney(p.amount_kobo)}</span>
                    </span>
                    <span className="ah-inkstamp ah-inkstamp--muted">{p.status}</span>
                  </div>
                ))}
                {serviceOrders.map((o) => (
                  <div key={o.id} className="ah-desk-row">
                    <span className="ah-seal ah-seal--sm" aria-hidden="true"><Icon name="store" size={13} /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <b>{o.title}</b>
                      <span>{o.other_name} · {formatMoney(o.amount_kobo)}</span>
                    </span>
                    <span className="ah-inkstamp ah-inkstamp--muted">{o.status}</span>
                  </div>
                ))}
              </>
            )}

            {/* studio card */}
            {canCreate && (
              <div className="ah-studio-card">
                <div className="ah-poster-mini" aria-hidden="true">
                  <span>BookVerse</span>
                  <b>Your cover</b>
                  <span>Studio</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="ah-k">The Studio</p>
                  <h3>Make a launch poster</h3>
                  <p>Fifteen templates, your cover, your words. Export as PNG, JPG or PDF.</p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Link href="/dashboard/studio" className="ah-stamp ah-stamp--paper ah-stamp--sm">Open the Studio</Link>
                    {hasAny(["author", "promoter"]) && (
                      <Link href="/dashboard/studio/planner" className="ah-stamp ah-stamp--paper ah-stamp--sm">Plan a campaign</Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── SIDE COLUMN ──────────────────────────── */}
          <div>
            <div className="ah-sec-head" style={{ marginTop: 24 }}>
              <h2>Notes</h2>
              <Link href="/dashboard/notifications">See all{newCount ? ` · ${newCount} new` : ""}</Link>
            </div>
            {notifications.length === 0 ? (
              <p style={{ fontSize: 14.5, color: "var(--muted)", padding: "10px 0" }}>
                Nothing new. We only ping you for real things.
              </p>
            ) : (
              <div>
                {notifications.map((n) => (
                  <Link key={n.id} href={n.href || "/dashboard/notifications"} className="ah-note-row">
                    <span className="ah-waxdot" style={n.read_at ? { background: "#C6B79D", boxShadow: "none" } : undefined} />
                    <div style={{ minWidth: 0 }}>
                      <b>{n.title}</b>
                      <p>{n.body || relativeTime(n.created_at)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="ah-dash-card">
              <p className="ah-k">Ask Mimo</p>
              <h3>{isAuthor ? "One small next step." : "Find your next book."}</h3>
              <p>
                {isAuthor
                  ? "A sample chapter sells more books than a perfect cover. Paste one honest page today, then share the link."
                  : "Add three books to your reading list. A shelf is a plan for the evenings ahead."}
              </p>
              <Link href={isAuthor ? "/dashboard/chat" : "/discover"} className="ah-more">
                {isAuthor ? "Ask Mimo for a hook" : "Browse the shelf"} <Icon name="arrow" size={15} />
              </Link>
            </div>

            <div className="ah-dash-card">
              <p className="ah-k">Your roles</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "8px 0" }}>
                {roles.map((role) => (
                  <span key={role} style={{ fontSize: 12.5, padding: "4px 10px", border: "1px solid var(--line)", borderRadius: 2, color: "#5f5142" }}>
                    {ROLE_INFO[role]?.label ?? role}
                  </span>
                ))}
              </div>
              <p style={{ fontSize: 13.5 }}>
                {roles.length === 1 ? "Add another role in your profile to open more of the desk." : "Your dashboard changes with the work you do."}
              </p>
              <Link href="/dashboard/profile" className="ah-more">Manage roles</Link>
            </div>

            <div className="ah-dash-card">
              <p className="ah-k">Quick links</p>
              <div style={{ marginTop: 10 }}>
                <SignOutButton className="ah-stamp ah-stamp--sm" label="Sign out" showLabel />
              </div>
              <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                {[
                  ...(hasAny(["author", "promoter"]) ? [{ href: "/dashboard/studio/planner", label: "Plan a book campaign", icon: "calendar" as const }] : []),
                  { href: "/clubs", label: "Find a reading club", icon: "users" as const },
                  ...(canSell ? [{ href: "/services", label: "Hire a book professional", icon: "store" as const }] : []),
                  { href: "/dashboard/settings", label: "Change colours and fonts", icon: "eye" as const },
                  ...(user.is_admin ? [{ href: "/admin", label: "Open the admin desk", icon: "shield" as const }] : []),
                  ...(isAuthor ? [{ href: "/dashboard/wallet", label: "View your earnings", icon: "wallet" as const }] : []),
                ].map((link) => (
                  <Link key={link.href} href={link.href} style={{ display: "flex", alignItems: "center", gap: 9, fontSize: 14.5, color: "#5c4735" }}>
                    <Icon name={link.icon} size={15} /> {link.label}
                    <Icon name="chevron" size={13} style={{ marginLeft: "auto", opacity: 0.5 }} />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p style={{ marginTop: 22, fontSize: 12, color: "var(--muted)" }}>
          Member since {humanDate(user.created_at)} · Wallet balances in this beta are test funds, not withdrawable.
        </p>
      </div>

      <div style={{ marginTop: 22 }}>
        <PictureScroll pictures={ROOM_SCROLL} title="Around the reading room." tone="ink" hint="Swipe the pictures" />
      </div>
    </div>
  );
}
