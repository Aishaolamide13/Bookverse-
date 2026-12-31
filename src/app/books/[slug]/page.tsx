import Link from "next/link";
import { notFound } from "next/navigation";
import { AfterHoursFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { Torn } from "@/components/AfterHours";
import { getBookBySlug, getBookReviews, listPublishedBooks, type PublicBook } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { hasBookAccess } from "@/lib/orders";
import { humanDate } from "@/lib/money";
import { localPrice } from "@/lib/currency";
import { viewerCurrency } from "@/lib/geo";
import { excerpt } from "@/lib/format";
import { BuyButton, ReadingListButton, ReviewForm } from "@/components/BookActionsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const book = await getBookBySlug(slug).catch(() => null);
  return { title: book ? book.title : "Book", description: book ? excerpt(book.description, 150) : undefined };
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const book = await getBookBySlug(slug);
  if (!book) notFound();
  const currency = await viewerCurrency();
  const price = localPrice(book.price_kobo, currency);
  const user = await getCurrentUser();
  const isOwner = user?.id === book.author_id;
  if (book.status !== "published" && !isOwner) notFound();

  const [reviews, authorRows, access, extras, related] = await Promise.all([
    getBookReviews(book.id).catch(() => []),
    query<{ id: string; name: string; pen_name: string | null; bio: string; slug: string; avatar_file_id: string | null; primary_role: string }>(
      "select id, name, pen_name, bio, slug, avatar_file_id, primary_role from users where id = $1",
      [book.author_id],
    ),
    user ? hasBookAccess(user.id, book) : Promise.resolve(false),
    user
      ? query<{ in_list: boolean; percent: number; my_rating: number | null; my_review: string | null }>(
          `select
             exists(select 1 from reading_list where user_id = $1 and book_id = $2) as in_list,
             coalesce((select percent from reading_progress where user_id = $1 and book_id = $2), 0) as percent,
             (select rating from reviews where user_id = $1 and book_id = $2) as my_rating,
             (select body from reviews where user_id = $1 and book_id = $2) as my_review`,
          [user.id, book.id],
        )
      : Promise.resolve([]),
    listPublishedBooks({ genre: book.genre, perPage: 4 }).catch(() => ({ books: [] as PublicBook[] })),
  ]);
  const author = authorRows[0];
  const progress = extras[0]?.percent ?? 0;
  const inList = extras[0]?.in_list ?? false;
  const myReview = extras[0]?.my_rating ? { rating: extras[0].my_rating, body: extras[0].my_review ?? "" } : undefined;
  const samples = (book as PublicBook & { samples?: { title: string; content: string }[] }).samples;
  const sampleList = Array.isArray(samples) ? samples : [];
  const firstSample = sampleList[0];
  const relatedBooks = related.books.filter((b) => b.id !== book.id).slice(0, 4);
  const readerHref = access || isOwner || book.is_free ? `/read/${book.id}` : `/read/${book.id}`;

  return (
    <>
      <SiteHeader />
      <main>
        <div className="ah">
          {book.status !== "published" && (
            <div className="ah-wrap" style={{ paddingTop: 18 }}>
              <div className="notice">
                <Icon name="lock" size={16} />
                <div><b>Private preview.</b> This book is {book.status}. Only you can see this page until you publish.</div>
              </div>
            </div>
          )}

          {/* ── TOP: the book on the green table ─────────── */}
          <section className="ah-bp-top">
            <div className="ah-bp-top-in">
              <header className="top" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "14px 18px 6px" }}>
                <Link href="/discover" className="ah-dash-iconbtn" aria-label="Back to discover" style={{ color: "var(--paper)", borderColor: "rgba(247,241,227,.7)" }}>
                  <Icon name="back" size={18} />
                </Link>
                <span className="ah-bp-crumb">{book.genre}</span>
                <Link href="#get" className="ah-dash-iconbtn" aria-label="Get this book" style={{ color: "var(--paper)", borderColor: "rgba(247,241,227,.7)" }}>
                  <Icon name="bookmark" size={17} />
                </Link>
              </header>

              <div className="ah-bp-stage">
                <div className="ah-bp-card" aria-hidden="true">
                  <span>BOOKVERSE LENDING CARD</span>
                  <b>{book.title}</b>
                  <i>{book.author_name}</i>
                  <i>Shelf: {book.genre}</i>
                </div>
                <BookCover book={book} size="lg" />
                <div className="ah-seal ah-bp-seal">{book.is_free ? "Free read" : access ? "In your library" : "Free sample"}</div>
              </div>

              <h1 className="ah-bp-title">{book.title}</h1>
              {book.subtitle && <p className="ah-bp-sub">{book.subtitle}</p>}
              <p className="ah-bp-by">
                by{" "}
                <Link href={`/discover?q=${encodeURIComponent(book.author_name)}`} style={{ color: "var(--paper)", fontWeight: 600, textDecoration: "underline", textDecorationColor: "rgba(224,168,58,.6)", textUnderlineOffset: 3 }}>
                  {book.author_name}
                </Link>
                {book.pages ? ` · ${book.pages} pages` : ""} · {book.language}
              </p>
              <p className="ah-bp-desc">{book.description}</p>
              {(book.tags?.length || book.genre) && (
                <div className="ah-bp-tags">
                  <span>{book.genre}</span>
                  {book.rating > 0 && <span>{book.rating.toFixed(1)} out of 5 · {book.review_count} {book.review_count === 1 ? "review" : "reviews"}</span>}
                  {book.tags?.slice(0, 4).map((tag) => <span key={tag}>#{tag}</span>)}
                </div>
              )}

              <div className="ah-bp-price">
                <b>{book.is_free ? "Free" : price}</b>
                <span>{access && !isOwner ? "In your library" : book.is_free ? "Read in BookVerse at no cost." : "Pay once. Read it here."}</span>
              </div>

              <div className="ah-bp-cta" id="get">
                {isOwner ? (
                  <>
                    <Link href={`/dashboard/books/${book.id}`} className="btn btn-lg btn-block">
                      <Icon name="edit" size={15} /> Edit your book
                    </Link>
                    <Link href={readerHref} className="btn btn-ghost btn-block">
                      Open the reader
                    </Link>
                  </>
                ) : access ? (
                  <>
                    <Link href={readerHref} className="ah-bm ah-bm--wide">
                      {progress > 0 ? `Continue reading · ${progress}%` : "Start reading"} <Icon name="book" size={16} />
                    </Link>
                    {progress > 0 && (
                      <div className="meter" style={{ background: "rgba(247,241,227,.18)" }}>
                        <span style={{ width: `${progress}%` }} />
                      </div>
                    )}
                    {user && <ReadingListButton bookId={book.id} initial={inList} />}
                  </>
                ) : (
                  <>
                    {sampleList.length > 0 && (
                      <Link href={readerHref} className="ah-bm ah-bm--wide">
                        Read the first chapter <Icon name="book" size={16} />
                      </Link>
                    )}
                    {user ? (
                      book.is_free ? (
                        <Link href={readerHref} className="btn btn-lg btn-block">
                          Read free <Icon name="book" size={16} />
                        </Link>
                      ) : (
                        <BuyButton bookId={book.id} price={price} alreadyOwned={false} />
                      )
                    ) : (
                      <Link href={`/login?next=/books/${book.slug}`} className="ah-stamp ah-stamp--paper ah-stamp--wide">
                        Sign in to get this book
                      </Link>
                    )}
                    {user && <ReadingListButton bookId={book.id} initial={inList} />}
                  </>
                )}
              </div>

              <div className="ah-rules">
                <b>How reading works</b>
                <p>The first chapter is free, right here.</p>
                <p>After you pay, read the whole book inside BookVerse. Download only if the author allows it.</p>
                <p>A failed payment gives no access and costs you nothing.</p>
              </div>
            </div>
            <Torn />
          </section>

          {/* ── SAMPLE ───────────────────────────────────── */}
          {firstSample && (
            <section className="ah-sample ah-paper">
              <div className="ah-wrap" style={{ maxWidth: 760 }}>
                {firstSample.title && (
                  <>
                    <p className="ah-k">Free sample</p>
                    <h2 className="ah-sample-h">{firstSample.title}</h2>
                  </>
                )}
                <p className="ah-booktext">
                  {firstSample.content ? (
                    <>
                      <span className="ah-dropcap">{firstSample.content.trim().charAt(0)}</span>
                      {excerpt(firstSample.content.trim().slice(1), 620)}
                    </>
                  ) : (
                    excerpt(firstSample.content, 620)
                  )}
                </p>
                <Link href={readerHref} className="ah-more">
                  Keep reading in the reader <Icon name="arrow" size={15} />
                </Link>
              </div>
            </section>
          )}

          <div className="ah-sec-div" style={{ margin: "4px 18px" }} />

          {/* ── CATALOGUE CARD ───────────────────────────── */}
          <section className="ah-sec ah-paper" style={{ paddingTop: 22 }}>
            <div className="ah-wrap" style={{ maxWidth: 760 }}>
              <div className="ah-lcard-wrap">
                <div className="ah-lcard">
                  <div className="ah-lcard-top">
                    <span>Catalogue card</span>
                    <span>{book.genre}</span>
                  </div>
                  <div className="ah-lcard-rule" />
                  <div className="ah-cat-grid">
                    <div><span>Author</span><b>{book.author_name}</b></div>
                    <div><span>Shelf</span><b>{book.genre}</b></div>
                    <div><span>Pages</span><b>{book.pages || "To be set"}</b></div>
                    <div><span>Language</span><b>{book.language}</b></div>
                    <div><span>Sample</span><b>Free</b></div>
                    <div><span>Full book</span><b>{book.is_free ? "Free" : price}</b></div>
                  </div>
                  <div className="ah-lcard-stamp">{book.is_free ? "No payment" : "Pay once"}</div>
                </div>
              </div>
            </div>
          </section>

          {/* ── READER NOTES ─────────────────────────────── */}
          <section className="ah-sec ah-paper" style={{ paddingTop: 14 }}>
            <div className="ah-wrap" style={{ maxWidth: 760 }}>
              <h2 className="ah-h2" style={{ fontSize: 28 }}>Reader notes</h2>
              {user && access && !isOwner && (
                <div style={{ margin: "10px 0 18px" }}>
                  <ReviewForm bookId={book.id} existing={myReview} />
                </div>
              )}
              {reviews.length === 0 ? (
                <p className="ah-lead" style={{ fontSize: 15.5 }}>No reviews yet. The first honest note is always the loveliest.</p>
              ) : (
                <div className="ah-notes">
                  {reviews.map((review) => (
                    <div key={review.id} className="ah-note">
                      <span className="ah-note-av">
                        {review.avatar_file_id ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={`/api/files/${review.avatar_file_id}`} alt="" loading="lazy" />
                        ) : (
                          initials(review.user_name)
                        )}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                          <b>{review.user_name}</b>
                          <small>{humanDate(review.created_at)}</small>
                        </div>
                        <div className="ah-stars" aria-label={`${review.rating} out of 5 stars`}>
                          {"★".repeat(review.rating)}
                          {"☆".repeat(5 - review.rating)}
                        </div>
                        <p>{review.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {author && (
                <div className="ah-bp-author">
                  <span className="ah-note-av" style={{ width: 48, height: 48, fontSize: 17 }}>
                    {author.avatar_file_id ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/files/${author.avatar_file_id}`} alt="" loading="lazy" />
                    ) : (
                      initials(author.pen_name || author.name)
                    )}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="ah-k" style={{ marginBottom: 2 }}>The author</p>
                    <b style={{ fontFamily: "var(--display)", fontSize: 20, fontWeight: 600 }}>{author.pen_name || author.name}</b>
                    <p>{author.bio || `${author.name} writes ${book.genre.toLowerCase()} and publishes on BookVerse.`}</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* ── MORE IN THIS SHELF ───────────────────────── */}
          {relatedBooks.length > 0 && (
            <section className="ah-sec ah-paper" style={{ paddingTop: 0 }}>
              <div className="ah-wrap">
                <h2 className="ah-h2" style={{ fontSize: 28 }}>More in {book.genre}</h2>
                <div className="ah-shelf-row">
                  {relatedBooks.map((b) => (
                    <Link key={b.id} href={`/books/${b.slug}`} className="ah-bk" title={b.title}>
                      <BookCover book={b} size="md" />
                      <span className="ah-bk-board ah-wood" aria-hidden="true" />
                      <div className="ah-bk-m">
                        <b>{b.title}</b>
                        <span>{b.author_name}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* ── STICKY BUY BAR ───────────────────────────── */}
          <div className="ah-buybar">
            <div className="ah-buybar-in">
              <div>
                <b>{book.is_free ? "Free" : price}</b>
                <span>{access ? "In your library" : "Pay once. Read it here."}</span>
              </div>
              <Link href={readerHref} className="ah-bm ah-bm--sm">
                {access ? "Continue reading" : "First chapter free"}
              </Link>
            </div>
          </div>
        </div>
      </main>
      <AfterHoursFooter />
    </>
  );
}
