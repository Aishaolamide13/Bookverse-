import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { SectionHead, Stars } from "@/components/Ui";
import { catalogStats, getFeaturedBooks, listClubs, listServices, type PublicBook } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { localPrice } from "@/lib/currency";
import { viewerCurrency } from "@/lib/geo";
import { ROLE_INFO } from "@/lib/constants";

export const dynamic = "force-dynamic";

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

const POSTER_SAMPLES = [
  {
    bg: "linear-gradient(150deg,#2a211b,#4a382b)",
    eyebrow: "NEW FROM THE DESK OF",
    title: "The book that\nkeeps you\nup till dawn.",
    color: "#faf3e6",
    emoji: "🌙",
  },
  {
    bg: "linear-gradient(150deg,#f6eee1,#eadcc7)",
    eyebrow: "PREORDER OPEN",
    title: "A story steeped\nin old letters\nand hope.",
    color: "#3b2a1d",
    emoji: "📚",
  },
  {
    bg: "linear-gradient(150deg,#8c3b2e,#5c2419)",
    eyebrow: "ONE WEEK ONLY",
    title: "25% off\nthe paperback",
    color: "#fff6e9",
    emoji: "🏷️",
  },
];

export default async function HomePage() {
  const currency = await viewerCurrency();
  const [featured, clubs, services, stats] = await Promise.all([
    safe<PublicBook[]>(getFeaturedBooks(6), []),
    safe(listClubs(), []),
    safe(listServices(), []),
    safe(catalogStats(), { books: 0, authors: 0, readers: 0, sales: 0 }),
  ]);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="page">
            <div className="hero-grid">
              <div className="rise">
                <div className="row wrap" style={{ gap: 10, marginBottom: 22 }}>
                  <span className="tag">
                    <span style={{ width: 6, height: 6, borderRadius: 9, background: "var(--sage)", display: "inline-block" }} />
                    Public beta · open worldwide
                  </span>
                  <span className="tag tag-plain">Every story, every reader</span>
                </div>
                <h1>
                  Every story
                  <br />
                  deserves
                  <br />
                  <em>its reader.</em>
                </h1>
                <p className="lead" style={{ maxWidth: 510, marginTop: 24 }}>
                  A beautiful home for books, writers and the people who love them. Read a free sample,
                  publish in a calm atelier, join a reading room, and grow your author business — anywhere in the world.
                </p>

                <form action="/discover" className="card" style={{ display: "flex", gap: 8, padding: 8, marginTop: 28, maxWidth: 520, borderRadius: 999 }}>
                  <div className="row" style={{ paddingLeft: 10, color: "var(--muted)" }}>
                    <Icon name="search" size={18} />
                  </div>
                  <input
                    className="input"
                    name="q"
                    placeholder="Search a title, author or genre…"
                    aria-label="Search books"
                    style={{ border: 0, background: "transparent", boxShadow: "none", paddingLeft: 0 }}
                  />
                  <button className="btn" type="submit">
                    Search
                  </button>
                </form>

                <div className="row wrap" style={{ gap: 12, marginTop: 18 }}>
                  <Link href="/register" className="btn btn-lg btn-gold">
                    Start your shelf <Icon name="arrow" size={16} />
                  </Link>
                  <Link href="/discover" className="btn btn-lg btn-ghost">
                    Explore books
                  </Link>
                </div>

                <div className="hero-stats">
                  <div className="hero-stat">
                    <b>{stats.books || "—"}</b>
                    <span>BOOKS ON THE SHELF</span>
                  </div>
                  <div className="hero-stat">
                    <b>{stats.authors || "—"}</b>
                    <span>AUTHORS PUBLISHING</span>
                  </div>
                  <div className="hero-stat">
                    <b>{stats.readers || "—"}</b>
                    <span>MEMBERS</span>
                  </div>
                  <div className="hero-stat">
                    <b>100%</b>
                    <span>FREE SAMPLES FIRST</span>
                  </div>
                </div>
              </div>

              <div className="hero-stage rise delay-1">
                <div className="hero-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/reading-nook.jpg" alt="A warm reading nook with books, coffee and afternoon light" />
                </div>
                <div className="hero-float float-momo">
                  <div className="hero-mimo-note">
                    <b>Hi, I&apos;m Mimo!</b> How can I help you today?
                  </div>
                  <Mascot size={108} mood="wave" />
                </div>
                <div className="hero-float float-quote">
                  <div className="eyebrow" style={{ marginBottom: 8 }}>Reader note</div>
                  <p className="serif" style={{ fontSize: 17, lineHeight: 1.35 }}>
                    “I saw my mother in this book. I had to call her.”
                  </p>
                  <div className="tiny muted" style={{ marginTop: 8 }}>Ada · The Reading Room</div>
                </div>
                <div className="hero-float float-progress">
                  <div className="spread" style={{ marginBottom: 8 }}>
                    <span className="tiny" style={{ fontWeight: 700 }}>The Salt Road</span>
                    <span className="tiny muted">68%</span>
                  </div>
                  <div className="meter">
                    <span style={{ width: "68%" }} />
                  </div>
                  <div className="row" style={{ marginTop: 10, gap: 6 }}>
                    <span className="tag" style={{ padding: "3px 8px", fontSize: 10 }}>Chapter 9</span>
                    <span className="tiny muted">Keep going →</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {["Literary fiction", "Romance", "Mystery", "Fantasy", "Poetry", "Memoir", "Thriller", "Young adult", "History", "Science fiction", "Literary fiction", "Romance", "Mystery", "Fantasy", "Poetry", "Memoir", "Thriller", "Young adult", "History", "Science fiction"].map((word, i) => (
              <span key={`${word}-${i}`}>{word} <i>✦</i></span>
            ))}
          </div>
        </div>

        <div className="page" style={{ paddingTop: 26 }}>
          <div className="card" style={{ padding: "14px 22px", display: "flex", gap: 26, flexWrap: "wrap", alignItems: "center", justifyContent: "center", fontSize: 12.5, color: "var(--muted)" }}>
            <span className="row" style={{ gap: 8 }}><Icon name="book" size={15} /> Free samples on every paid book</span>
            <span className="row" style={{ gap: 8 }}><Icon name="shield" size={15} /> Secure hosted checkout</span>
            <span className="row" style={{ gap: 8 }}><Icon name="studio" size={15} /> Creative Studio</span>
            <span className="row" style={{ gap: 8 }}><Icon name="users" size={15} /> Reading rooms & events</span>
            <span className="row" style={{ gap: 8 }}><Icon name="sparkles" size={15} /> Mimo, your writing companion</span>
          </div>
        </div>

        <section className="section">
          <div className="page">
            <SectionHead
              eyebrow="On the shelf this week"
              title="Stories that hold you."
              body="Hand-picked from the BookVerse shelf. Every paid book offers a free sample, so you can fall in before you buy."
              action={
                <Link href="/discover" className="btn btn-ghost">
                  Browse the shelf <Icon name="arrow" size={15} />
                </Link>
              }
            />
            {featured.length === 0 ? (
              <div className="empty">
                <Mascot size={60} mood="think" />
                <h3 style={{ marginTop: 10 }}>The shelf is being arranged.</h3>
                <p className="muted small">Be the first author to publish a book on BookVerse.</p>
                <Link href="/register" className="btn btn-sm" style={{ marginTop: 14 }}>Publish your book</Link>
              </div>
            ) : (
              <div className="grid grid-4" style={{ gap: 26 }}>
                {featured.slice(0, 4).map((book) => (
                  <Link key={book.id} href={`/books/${book.slug}`} className="shelf-item">
                    <BookCover book={book} size="lg" className="book-cover" />
                    <div className="shelf-meta">
                      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                        <div className="shelf-title">{book.title}</div>
                        <span className="tag" style={{ padding: "3px 9px", fontSize: 10.5, flex: "none" }}>
                          {book.is_free ? "Free" : localPrice(book.price_kobo, currency)}
                        </span>
                      </div>
                      <div className="shelf-author">by {book.author_name}</div>
                      <div className="row" style={{ marginTop: 6 }}>
                        <Stars rating={book.rating} count={book.review_count} />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="section" style={{ paddingTop: 12 }}>
          <div className="page">
            <div className="panel card-lg" style={{ padding: 0, overflow: "hidden" }}>
              <div className="grid grid-2" style={{ gap: 0 }}>
                <div style={{ padding: "46px 44px" }}>
                  <div className="eyebrow" style={{ marginBottom: 12 }}>The studio</div>
                  <h2 style={{ fontSize: "clamp(30px,3.4vw,42px)" }}>
                    Make the cover.
                    <br />
                    Make the campaign.
                  </h2>
                  <p className="muted" style={{ marginTop: 14, maxWidth: 430 }}>
                    BookVerse Creative Studio is a real editor: 15 art-directed templates, your cover and photos,
                    fonts, shapes and stickers. Undo, save, duplicate, export PNG, JPG or PDF. The Marketing Planner
                    writes a 14-day campaign you can edit, copy and export.
                  </p>
                  <div className="stack" style={{ gap: 12, marginTop: 22 }}>
                    {["Book launch & preorder templates", "Editable campaign calendar with captions and hooks", "Export-ready for social, email and print"].map((line) => (
                      <div key={line} className="row" style={{ gap: 10 }}>
                        <span className="tag tag-good" style={{ padding: 3, width: 22, height: 22, justifyContent: "center" }}>
                          <Icon name="check" size={12} />
                        </span>
                        <span className="small" style={{ color: "#5a4433" }}>{line}</span>
                      </div>
                    ))}
                  </div>
                  <div className="row wrap" style={{ gap: 10, marginTop: 26 }}>
                    <Link href="/dashboard/studio" className="btn">Open the Studio <Icon name="arrow" size={15} /></Link>
                    <Link href="/dashboard/studio/planner" className="btn btn-ghost">Plan a campaign</Link>
                  </div>
                </div>
                <div style={{ background: "#efe3d2", padding: 34, position: "relative", minHeight: 430 }} className="dotgrid">
                  <div className="poster-row" style={{ display: "flex", gap: 16, justifyContent: "center", alignItems: "center", height: "100%" }}>
                    {POSTER_SAMPLES.map((p, i) => (
                      <div
                        key={p.title}
                        style={{
                          background: p.bg,
                          color: p.color,
                          width: i === 1 ? 190 : 160,
                          aspectRatio: "4 / 5",
                          borderRadius: 6,
                          padding: 18,
                          boxShadow: "0 20px 40px rgba(43,31,21,0.22)",
                          transform: `rotate(${i === 0 ? -7 : i === 2 ? 6 : 0}deg) translateY(${i === 1 ? -18 : 10}px)`,
                          position: "relative",
                          border: "1px solid rgba(255,255,255,0.18)",
                        }}
                      >
                        <div style={{ fontSize: 7, letterSpacing: "0.2em", fontWeight: 700, opacity: 0.75 }}>{p.eyebrow}</div>
                        <div className="serif" style={{ fontSize: i === 1 ? 20 : 18, lineHeight: 1.1, marginTop: 16, whiteSpace: "pre-line" }}>{p.title}</div>
                        <span style={{ position: "absolute", bottom: 14, right: 14, fontSize: 22 }}>{p.emoji}</span>
                      </div>
                    ))}
                  </div>
                  <div className="tag" style={{ position: "absolute", bottom: 18, left: "50%", transform: "translateX(-50%)", background: "#fffbf4" }}>
                    <Icon name="image" size={13} /> Real templates, not mockups
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 12 }}>
          <div className="page">
            <SectionHead
              eyebrow="Every seat at the table"
              title="One home for the whole craft."
              body="Writing is not only writing. BookVerse gives each professional role a dashboard that fits the work."
            />
            <div className="grid grid-4" style={{ gap: 16 }}>
              {Object.entries(ROLE_INFO).slice(0, 7).map(([key, role]) => (
                <Link key={key} href={`/register?role=${key}`} className="card card-pad card-hover" style={{ minHeight: 152 }}>
                  <div style={{ fontSize: 25 }}>{role.emoji}</div>
                  <h3 style={{ fontSize: 20, marginTop: 10 }}>{role.label}</h3>
                  <p className="small muted" style={{ marginTop: 5 }}>{role.blurb}</p>
                </Link>
              ))}
              <div className="card card-pad" style={{ background: "#3b2a1e", color: "#fbf4e7", borderColor: "#3b2a1e", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <Mascot size={54} mood="happy" />
                <div>
                  <div className="serif" style={{ fontSize: 19, marginTop: 12 }}>Not sure where you fit?</div>
                  <Link href="/register" className="small" style={{ color: "#e0be8c", display: "inline-block", marginTop: 6 }}>
                    Pick your roles later →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 12 }}>
          <div className="page">
            <div className="grid grid-2" style={{ gap: 22, alignItems: "stretch" }}>
              <div className="card card-lg">
                <div className="spread" style={{ marginBottom: 18 }}>
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>Reading rooms</div>
                    <h2 style={{ fontSize: 30 }}>Find your people, not just books.</h2>
                  </div>
                  <Mascot size={58} mood="idle" />
                </div>
                <div className="stack" style={{ gap: 0 }}>
                  {clubs.slice(0, 3).map((club) => (
                    <Link key={club.id} href={`/clubs/${club.slug}`} className="list-row">
                      <div className="ledger-icon"><Icon name="users" size={17} /></div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600 }}>{club.name}</div>
                        <div className="tiny muted">{club.city || "Online"} · {club.members} members · {club.events} events</div>
                      </div>
                      <Icon name="chevron" size={16} />
                    </Link>
                  ))}
                  {clubs.length === 0 && <p className="muted small">Reading clubs open soon.</p>}
                </div>
                <Link href="/clubs" className="btn btn-ghost btn-sm" style={{ marginTop: 16 }}>All reading clubs</Link>
              </div>

              <div className="card card-lg">
                <div className="spread" style={{ marginBottom: 18 }}>
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>Book professionals</div>
                    <h2 style={{ fontSize: 30 }}>Hire the hands that polish the work.</h2>
                  </div>
                  <span className="tag"><Icon name="store" size={13} /> Marketplace</span>
                </div>
                <div className="stack" style={{ gap: 0 }}>
                  {services.slice(0, 3).map((service) => (
                    <div key={service.id} className="list-row">
                      <div className="avatar">{service.provider_name.slice(0, 1)}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600 }}>{service.title}</div>
                        <div className="tiny muted">{service.provider_name} · {service.category} · {service.delivery_days} days</div>
                      </div>
                      <span className="small" style={{ fontWeight: 600 }}>{formatMoney(service.price_kobo)}</span>
                    </div>
                  ))}
                  {services.length === 0 && <p className="muted small">Service listings open soon.</p>}
                </div>
                <Link href="/services" className="btn btn-ghost btn-sm" style={{ marginTop: 16 }}>Browse services</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 12 }}>
          <div className="page">
            <div className="card-lg" style={{ background: "linear-gradient(135deg,#3b2a1e,#5d4230)", color: "#fbf4e7", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", right: -40, bottom: -50, opacity: 0.14 }}>
                <Mascot size={300} mood="happy" />
              </div>
              <div style={{ maxWidth: 620, position: "relative" }}>
                <div className="eyebrow" style={{ color: "#d9b98c", marginBottom: 12 }}>Your next chapter</div>
                <h2 style={{ color: "#fbf4e7", fontSize: "clamp(32px,4vw,52px)" }}>
                  Put your manuscript
                  <br />
                  in good hands.
                </h2>
                <p style={{ color: "#e3d3bf", marginTop: 14, fontSize: 16 }}>
                  It takes ten minutes to set up a book. Upload the cover and manuscript, add a sample chapter,
                  set your price, and publish when you are ready. No card needed to join the beta.
                </p>
                <div className="row wrap" style={{ gap: 12, marginTop: 26 }}>
                  <Link href="/register?role=author" className="btn btn-gold btn-lg">Publish a book</Link>
                  <Link href="/discover" className="btn btn-lg" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.2)" }}>
                    Read first
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
