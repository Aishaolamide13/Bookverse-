import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { AfterHoursFooter } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { PictureScroll, Torn } from "@/components/AfterHours";
import { catalogStats, getFeaturedBooks, listClubs, listServices, type PublicBook } from "@/lib/catalog";
import { formatMoney } from "@/lib/money";
import { localPrice } from "@/lib/currency";
import { viewerCurrency } from "@/lib/geo";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { READER_SCROLL, WRITER_SCROLL, PICTURES } from "@/lib/art";

export const dynamic = "force-dynamic";

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

const SPINE_COLOURS = ["#1F3D36", "#6E1F2C", "#171A2B", "#7A4A22", "#1F3D36", "#4A2E4F", "#6E1F2C", "#171A2B"];

export default async function HomePage() {
  const currency = await viewerCurrency();
  const user = await getCurrentUser().catch(() => null);
  const [featured, clubs, services, stats, genres, reviewRows] = await Promise.all([
    safe<PublicBook[]>(getFeaturedBooks(6), []),
    safe(listClubs(), []),
    safe(listServices(), []),
    safe(catalogStats(), { books: 0, authors: 0, readers: 0, sales: 0 }),
    safe(
      query<{ genre: string; n: number }>(
        "select genre, count(*)::int as n from books where status = 'published' group by genre order by n desc, genre asc limit 8",
      ),
      [] as { genre: string; n: number }[],
    ),
    safe(
      query<{ body: string; rating: number; reader: string; title: string; slug: string }>(
        `select r.body, r.rating, coalesce(u.pen_name, u.name) as reader, b.title, b.slug
         from reviews r join users u on u.id = r.user_id join books b on b.id = r.book_id
         where b.status = 'published' order by r.rating desc, r.created_at desc limit 1`,
      ),
      [] as { body: string; rating: number; reader: string; title: string; slug: string }[],
    ),
  ]);

  const quote = reviewRows[0];
  const publishHref = user ? "/dashboard/books/new" : "/register?role=author";
  const roomClub = clubs[0];

  return (
    <>
      <SiteHeader />
      <main>
        <div className="ah">
          {/* ── HERO ─────────────────────────────────────── */}
          <section className="ah-hero">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PICTURES.nook.src} alt="A red-walled reading room with a brass lamp and shelves of old books" fetchPriority="high" />
            <div className="ah-hero-seal ah-seal">Open late</div>
            <div className="ah-hero-txt">
              <p className="ah-hero-k">Open late, like all good libraries</p>
              <h1>
                The library is <em>open late.</em>
              </h1>
              <p className="ah-hero-p">
                Books from Nigerian writers and the world. Read the first chapter free, then read the whole book right here.
              </p>
              <div className="ah-hero-cta">
                <Link href="/discover" className="ah-bm">
                  Find my next book <Icon name="arrow" size={17} />
                </Link>
                <Link href={publishHref} className="ah-stamp">
                  Publish my book
                </Link>
              </div>
            </div>
            <Torn />
          </section>

          {/* ── SHELF TONIGHT ────────────────────────────── */}
          <section className="ah-sec ah-paper">
            <div className="ah-wrap">
              <h2 className="ah-h2">On the shelf tonight.</h2>
              <p className="ah-lead">Pick a shelf. Every paid book opens with a free chapter.</p>

              {genres.length > 0 && (
                <>
                  <div className="ah-spines" aria-label="Browse by genre">
                    {genres.map((g, i) => (
                      <Link
                        key={g.genre}
                        href={`/discover?genre=${encodeURIComponent(g.genre)}`}
                        className={`ah-spine${i === 0 ? " is-on" : ""}`}
                        style={{ ["--c" as string]: SPINE_COLOURS[i % SPINE_COLOURS.length], width: i === 0 ? 42 : 36 } as React.CSSProperties}
                      >
                        <span>{g.genre}</span>
                      </Link>
                    ))}
                  </div>
                  <div className="ah-spine-shelf ah-wood" />
                  <p style={{ marginTop: 10, fontFamily: "var(--read)", fontStyle: "italic", fontSize: 14.5, color: "#6F6050" }}>
                    {genres[0].genre}. {genres[0].n} {genres[0].n === 1 ? "book" : "books"} on this shelf.
                  </p>
                </>
              )}

              {featured.length === 0 ? (
                <p className="ah-lead" style={{ marginTop: 18 }}>
                  The shelf is being arranged. Be the first author to publish a book on BookVerse.{" "}
                  <Link href={publishHref} className="ah-more">Publish your book</Link>
                </p>
              ) : (
                <div className="ah-shelf-row">
                  {featured.map((book) => (
                    <Link key={book.id} href={`/books/${book.slug}`} className="ah-bk" title={book.title}>
                      <BookCover book={book} size="md" />
                      <span className="ah-bk-board ah-wood" aria-hidden="true" />
                      <div className="ah-bk-m">
                        <b>{book.title}</b>
                        <span>{book.author_name}</span>
                        <em>{book.is_free ? "Free" : localPrice(book.price_kobo, currency)}</em>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              <Link href="/discover" className="ah-more">
                See all books <Icon name="arrow" size={16} />
              </Link>

              <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 22, paddingTop: 18, borderTop: "1px solid var(--line)" }}>
                <span style={{ fontFamily: "var(--read)", fontStyle: "italic", fontSize: 15, color: "var(--muted)" }}>
                  {stats.books} {stats.books === 1 ? "book" : "books"} on the shelves
                </span>
                <span style={{ fontFamily: "var(--read)", fontStyle: "italic", fontSize: 15, color: "var(--muted)" }}>
                  {stats.authors} {stats.authors === 1 ? "author" : "authors"} publishing
                </span>
                <span style={{ fontFamily: "var(--read)", fontStyle: "italic", fontSize: 15, color: "var(--muted)" }}>
                  Free sample in every paid book
                </span>
              </div>
            </div>
          </section>

          {/* ── PICTURE SCROLL: the library at night ────── */}
          <PictureScroll pictures={READER_SCROLL} title="Look around the library." tone="ink" hint="Swipe the pictures" />

          {/* ── READING ROOM BAND ────────────────────────── */}
          <section className="ah-room">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={PICTURES.room.src} alt="A reader in a green armchair reads in front of a tall bookshelf" loading="lazy" />
            <div className="ah-room-in">
              {quote ? (
                <>
                  <p className="ah-room-k">A reader&apos;s note</p>
                  <blockquote>&ldquo;{quote.body}&rdquo;</blockquote>
                  <p className="ah-room-by">
                    {quote.reader}, reader · {quote.title}
                  </p>
                </>
              ) : (
                <>
                  <p className="ah-room-k">The reading room</p>
                  <blockquote>Some rooms are built for reading.</blockquote>
                  <p className="ah-room-by">Meet readers who read like you do.</p>
                </>
              )}
              <div className="ah-room-cta">
                <Link href={roomClub ? `/clubs/${roomClub.slug}` : "/clubs"} className="ah-stamp">
                  Join {roomClub ? roomClub.name : "a reading room"}
                </Link>
                <Link href="/clubs" className="ah-stamp ah-stamp--sm">
                  See all reading rooms
                </Link>
              </div>
            </div>
            <Torn />
          </section>

          {/* ── FOR WRITERS ──────────────────────────────── */}
          <section className="ah-sec ah-paper">
            <div className="ah-wrap">
              <p className="ah-k">For writers</p>
              <h2 className="ah-h2">You wrote it. Now bring it to the shelf.</h2>
              <p className="ah-lead" style={{ maxWidth: 560 }}>
                Publish in a calm editor. Set your price. The rules stay plain: pay once, read it here, download only if you allow it.
              </p>
              <div className="ah-cta-col">
                <Link href={publishHref} className="ah-bm">
                  Publish my book
                </Link>
                <Link href="/welcome" className="ah-stamp">
                  See how publishing works
                </Link>
              </div>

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
                  <Link href="/dashboard/studio" className="ah-stamp ah-stamp--paper ah-stamp--sm">
                    Open the Studio
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <PictureScroll pictures={WRITER_SCROLL} title="From the desk to the shelf." tone="ink" hint="Swipe the pictures" />

          {/* ── LENDING CARD ─────────────────────────────── */}
          <section className="ah-sec ah-paper" style={{ paddingTop: 30 }}>
            <div className="ah-wrap">
              <div className="ah-lcard-wrap">
                <div className="ah-lcard">
                  <div className="ah-lcard-top">
                    <span>BookVerse lending card</span>
                    <span>Open to all</span>
                  </div>
                  <div className="ah-lcard-rule" />
                  <p className="ah-lcard-line">
                    <span>Name</span>
                    <b>{user ? user.name : "Any reader"}</b>
                  </p>
                  <p className="ah-lcard-line">
                    <span>Book</span>
                    <b>Your next one</b>
                  </p>
                  <ol className="ah-lcard-list">
                    <li>
                      <span className="ln">1</span>
                      <p><b>Read the first chapter free.</b> No card, no sign-up.</p>
                    </li>
                    <li>
                      <span className="ln">2</span>
                      <p><b>Pay for a book once.</b> Read the whole book inside BookVerse.</p>
                    </li>
                    <li>
                      <span className="ln">3</span>
                      <p><b>Free books cost nothing.</b> Read them in the app at no cost.</p>
                    </li>
                  </ol>
                  <div className="ah-lcard-stamp">No late fees</div>
                </div>
              </div>
            </div>
          </section>

          {/* ── ROOMS AND PROFESSIONALS ──────────────────── */}
          <section className="ah-sec ah-paper" style={{ paddingTop: 10 }}>
            <div className="ah-wrap ah-two">
              <div className="ah-panel">
                <p className="ah-k">Reading rooms</p>
                <h3>Find your people, not just books.</h3>
                {clubs.length === 0 ? (
                  <p style={{ fontSize: 14.5, color: "var(--muted)" }}>Reading rooms open soon.</p>
                ) : (
                  clubs.slice(0, 3).map((club) => (
                    <Link key={club.id} href={`/clubs/${club.slug}`} className="ah-list-row">
                      <span className="ah-seal ah-seal--sm" aria-hidden="true">R</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>{club.name}</b>
                        <small>
                          {club.city || "Online"} · {club.members} members · {club.events} events
                        </small>
                      </span>
                      <Icon name="chevron" size={15} className="ah-chev" />
                    </Link>
                  ))
                )}
                <Link href="/clubs" className="ah-more">
                  All reading rooms <Icon name="arrow" size={15} />
                </Link>
              </div>

              <div className="ah-panel">
                <p className="ah-k">Book professionals</p>
                <h3>Hire the hands that polish the work.</h3>
                {services.length === 0 ? (
                  <p style={{ fontSize: 14.5, color: "var(--muted)" }}>Service listings open soon.</p>
                ) : (
                  services.slice(0, 3).map((service) => (
                    <div key={service.id} className="ah-list-row">
                      <span className="ah-seal ah-seal--sm" aria-hidden="true">{service.provider_name.slice(0, 1)}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>{service.title}</b>
                        <small>
                          {service.provider_name} · {service.category} · {service.delivery_days} days
                        </small>
                      </span>
                      <em style={{ fontStyle: "normal", fontWeight: 700, fontSize: 13, color: "var(--ox)", flex: "none" }}>{formatMoney(service.price_kobo)}</em>
                    </div>
                  ))
                )}
                <Link href="/services" className="ah-more">
                  Browse services <Icon name="arrow" size={15} />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
      <AfterHoursFooter />
    </>
  );
}
