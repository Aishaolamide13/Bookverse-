import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { Avatar, Stars } from "@/components/Ui";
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

  return (
    <>
      <SiteHeader />
      <main>
        {book.status !== "published" && (
          <div className="page" style={{ paddingTop: 20 }}>
            <div className="notice">
              <Icon name="lock" size={16} />
              <div><b>Private preview.</b> This book is {book.status}. Only you can see this page until you publish.</div>
            </div>
          </div>
        )}

        <section className="page" style={{ padding: "42px 0 30px" }}>
          <div className="grid" style={{ gridTemplateColumns: "minmax(0, 1.5fr) minmax(300px, 0.8fr)", gap: 34, alignItems: "start" }}>
            <div>
              <div className="row wrap" style={{ gap: 8, marginBottom: 16 }}>
                <Link href="/discover" className="tiny muted">Discover</Link>
                <span className="tiny muted">/</span>
                <Link href={`/discover?genre=${encodeURIComponent(book.genre)}`} className="tiny muted">{book.genre}</Link>
              </div>
              <div className="row" style={{ alignItems: "flex-start", gap: 30, flexWrap: "wrap" }}>
                <BookCover book={book} size="lg" />
                <div style={{ flex: 1, minWidth: 260 }}>
                  <h1 style={{ fontSize: "clamp(32px,4vw,50px)", lineHeight: 1 }}>{book.title}</h1>
                  {book.subtitle && <p className="serif" style={{ fontSize: 20, color: "var(--bark)", marginTop: 8 }}>{book.subtitle}</p>}
                  <p className="muted" style={{ marginTop: 10 }}>
                    by <Link href={`/discover?q=${encodeURIComponent(book.author_name)}`} style={{ color: "var(--ink)", fontWeight: 600 }}>{book.author_name}</Link>
                    {" · "}{book.pages ? `${book.pages} pages · ` : ""}{book.language}
                  </p>
                  <div className="row wrap" style={{ gap: 10, marginTop: 14 }}>
                    <Stars rating={book.rating} count={book.review_count} />
                    <span className="tag">{book.genre}</span>
                    {book.is_free ? <span className="tag tag-good">Free read</span> : <span className="tag">{price}</span>}
                    {access && !isOwner && <span className="tag tag-good"><Icon name="check" size={12} /> In your library</span>}
                  </div>
                  <div className="row wrap" style={{ gap: 8, marginTop: 18 }}>
                    {book.tags?.map((tag) => <span key={tag} className="tag tag-plain">#{tag}</span>)}
                  </div>
                  <p className="prose-body" style={{ marginTop: 18, color: "#4a3a2d", maxWidth: 620 }}>
                    {book.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="card card-pad stack" style={{ gap: 12, position: "sticky", top: 92 }}>
              <div className="spread">
                <span className="eyebrow">Get this book</span>
                <span className={`tag ${book.is_free ? "tag-good" : ""}`}>{book.is_free ? "Free" : price}</span>
              </div>
              <div className="row" style={{ gap: 10 }}>
                <BookCover book={book} size="sm" />
                <div>
                  <div style={{ fontWeight: 600, lineHeight: 1.3 }}>{book.title}</div>
                  <div className="tiny muted">{book.author_name}</div>
                  <div className="tiny muted" style={{ marginTop: 4 }}>{book.sales_count} readers bought this</div>
                </div>
              </div>
              <hr className="hr" style={{ margin: "6px 0" }} />
              {isOwner ? (
                <>
                  <Link href={`/dashboard/books/${book.id}`} className="btn btn-block"><Icon name="edit" size={15} /> Edit your book</Link>
                  <Link href={`/read/${book.id}`} className="btn btn-ghost btn-block">Open the reader</Link>
                </>
              ) : access ? (
                <>
                  <Link href={`/read/${book.id}`} className="btn btn-lg btn-block">
                    {progress > 0 ? `Continue reading · ${progress}%` : "Start reading"} <Icon name="book" size={16} />
                  </Link>
                  {progress > 0 && <div className="meter"><span style={{ width: `${progress}%` }} /></div>}
                  {user && <ReadingListButton bookId={book.id} initial={inList} />}
                </>
              ) : (
                <>
                  {user ? (
                    book.is_free ? (
                      <Link href={`/read/${book.id}`} className="btn btn-lg btn-block">Read free <Icon name="book" size={16} /></Link>
                    ) : (
                      <BuyButton bookId={book.id} price={price} alreadyOwned={false} />
                    )
                  ) : (
                    <Link href={`/login?next=/books/${book.slug}`} className="btn btn-lg btn-block">Sign in to get this book <Icon name="arrow" size={16} /></Link>
                  )}
                  {sampleList.length > 0 && (
                    <Link href={`/read/${book.id}`} className="btn btn-ghost btn-block">Read a free sample</Link>
                  )}
                </>
              )}
              <div className="tiny muted" style={{ lineHeight: 1.7 }}>
                <div className="row" style={{ gap: 7 }}><Icon name="lock" size={12} /> Paid access starts only after Paystack confirms.</div>
                {!book.is_free && <div className="row" style={{ gap: 7, marginTop: 4 }}><Icon name="shield" size={12} /> Price shown in {currency} for your country. Card, OPay, transfer or USSD.</div>}
                <div className="row" style={{ gap: 7, marginTop: 4 }}><Icon name="shield" size={12} /> Secure hosted checkout. No card data touches BookVerse.</div>
              </div>
            </div>
          </div>
        </section>

        <section className="page" style={{ paddingBottom: 60 }}>
          <div className="grid" style={{ gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 0.8fr)", gap: 26, alignItems: "start" }}>
            <div className="stack" style={{ gap: 22 }}>
              {sampleList.length > 0 && (
                <div className="card card-pad">
                  <div className="spread" style={{ marginBottom: 14 }}>
                    <h2 style={{ fontSize: 24 }}>Sample chapters</h2>
                    <Link href={`/read/${book.id}`} className="small" style={{ color: "var(--clay)", fontWeight: 600 }}>Open reader →</Link>
                  </div>
                  <div className="stack" style={{ gap: 12 }}>
                    {sampleList.map((sample, i) => (
                      <div key={i} className="soft" style={{ padding: 16 }}>
                        <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                          <span style={{ fontWeight: 600 }}>{sample.title}</span>
                          <span className="tiny muted">Free</span>
                        </div>
                        <p className="prose-body small" style={{ color: "#5c4939", marginBottom: 0 }}>{excerpt(sample.content, 340)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="card card-pad">
                <div className="spread" style={{ marginBottom: 16 }}>
                  <h2 style={{ fontSize: 24 }}>Reader reviews</h2>
                  <span className="small muted">{book.review_count} {book.review_count === 1 ? "review" : "reviews"}</span>
                </div>
                {user && access && !isOwner && <div style={{ marginBottom: 18 }}><ReviewForm bookId={book.id} existing={myReview} /></div>}
                {reviews.length === 0 ? (
                  <p className="muted small">No reviews yet. The first honest note is always the loveliest.</p>
                ) : (
                  <div className="stack" style={{ gap: 16 }}>
                    {reviews.map((review) => (
                      <div key={review.id} className="list-row" style={{ alignItems: "flex-start", paddingTop: 12 }}>
                        <Avatar name={review.user_name} size={36} src={review.avatar_file_id ? `/api/files/${review.avatar_file_id}` : null} />
                        <div style={{ flex: 1 }}>
                          <div className="spread" style={{ alignItems: "baseline" }}>
                            <span style={{ fontWeight: 600, fontSize: 14 }}>{review.user_name}</span>
                            <span className="tiny muted">{humanDate(review.created_at)}</span>
                          </div>
                          <div className="rating" style={{ fontSize: 12, margin: "2px 0 5px" }}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                          <p className="small" style={{ color: "#574536" }}>{review.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <aside className="stack" style={{ gap: 20 }}>
              {author && (
                <div className="card card-pad stack" style={{ gap: 12 }}>
                  <div className="row" style={{ gap: 12 }}>
                    <Avatar name={author.pen_name || author.name} size={50} src={author.avatar_file_id ? `/api/files/${author.avatar_file_id}` : null} />
                    <div>
                      <div className="eyebrow">The author</div>
                      <div className="serif" style={{ fontSize: 20 }}>{author.pen_name || author.name}</div>
                    </div>
                  </div>
                  <p className="small muted">{author.bio || `${author.name} writes ${book.genre.toLowerCase()} and publishes on BookVerse.`}</p>
                  <div className="row wrap" style={{ gap: 6 }}>
                    <span className="tag tag-plain">{author.primary_role}</span>
                    <span className="tag tag-plain">{book.genre}</span>
                  </div>
                </div>
              )}

              {related.books.filter((b) => b.id !== book.id).length > 0 && (
                <div className="card card-pad">
                  <h3 style={{ fontSize: 19, marginBottom: 12 }}>More in {book.genre}</h3>
                  <div className="stack" style={{ gap: 12 }}>
                    {related.books.filter((b) => b.id !== book.id).slice(0, 3).map((b) => (
                      <Link key={b.id} href={`/books/${b.slug}`} className="row" style={{ gap: 10 }}>
                        <BookCover book={b} size="xs" />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.title}</div>
                          <div className="tiny muted">{b.author_name}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div className="soft" style={{ padding: 18 }}>
                <div className="row" style={{ gap: 8, marginBottom: 6 }}>
                  <Icon name="shield" size={15} style={{ color: "var(--sage)" }} />
                  <span className="small" style={{ fontWeight: 700 }}>Buy with confidence</span>
                </div>
                <p className="tiny muted">
                  Payments run on Paystack&apos;s hosted page. BookVerse never sees your card. If a payment fails, you are not charged and access is not granted.
                </p>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
