import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BookCover } from "@/components/BookCover";
import { EmptyState } from "@/components/Ui";
import { Icon } from "@/components/Icon";
import { formatMoney } from "@/lib/money";
import { CountUp, Reveal } from "@/components/Motion";
import { BookActions } from "./BookActions";

export const metadata = { title: "My books" };
export const dynamic = "force-dynamic";

type Row = {
  id: string;
  title: string;
  slug: string;
  status: string;
  price_kobo: number;
  is_free: boolean;
  cover_file_id: string | null;
  manuscript_file_id: string | null;
  updated_at: string;
  sales: number;
  revenue: number;
};

export default async function MyBooksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const books = await query<Row>(
    `select b.id, b.title, b.slug, b.status, b.price_kobo, b.is_free, b.cover_file_id, b.manuscript_file_id, b.updated_at,
       coalesce((select count(*) from orders o where o.book_id = b.id and o.status = 'paid'), 0)::int as sales,
       coalesce((select sum(o.author_share_kobo) from orders o where o.book_id = b.id and o.status = 'paid'), 0)::bigint as revenue
     from books b where b.author_id = $1 order by b.updated_at desc`,
    [user.id],
  );

  const published = books.filter((b) => b.status === "published").length;
  const sales = books.reduce((s, b) => s + b.sales, 0);
  const revenue = books.reduce((s, b) => s + Number(b.revenue), 0);
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <Reveal>
        <section className="desk-banner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="desk-banner-art"
            src="/img/author-desk.webp"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            style={{ objectPosition: "center 58%" }}
          />
          <div className="desk-banner-top">
            <div style={{ minWidth: 0 }}>
              <div className="eyebrow">Author desk</div>
              <h1>
                My <em>books</em>
              </h1>
              <p>{firstName}, your manuscripts live here. Save a draft today and publish when the pages are ready.</p>
            </div>
            <div className="desk-banner-actions">
              <Link href="/dashboard/wallet" className="btn btn-ghost btn-sm"><Icon name="wallet" size={14} /> Earnings</Link>
              <Link href="/dashboard/books/new" className="btn btn-gold btn-sm"><Icon name="plus" size={15} /> New book</Link>
            </div>
          </div>
          <div className="desk-banner-meta">
            <span className="desk-chip"><i /> {books.length} {books.length === 1 ? "book" : "books"}</span>
            <span className="desk-chip"><i /> {published} published</span>
          </div>
        </section>
      </Reveal>

      <div className="desk-stats">
        <div className="desk-stat">
          <div className="desk-stat-top"><span>Books</span><Icon name="book" size={15} /></div>
          <b><CountUp value={books.length} fallback="0" /></b>
          <small>{published} published</small>
        </div>
        <div className="desk-stat">
          <div className="desk-stat-top"><span>Sales</span><Icon name="trend" size={15} /></div>
          <b><CountUp value={sales} fallback="0" /></b>
          <small>Paid copies</small>
        </div>
        <div className="desk-stat">
          <div className="desk-stat-top"><span>Test earnings</span><Icon name="wallet" size={15} /></div>
          <b>{formatMoney(revenue)}</b>
          <small>Author share · test funds</small>
        </div>
      </div>

      {books.length === 0 ? (
        <>
          <Reveal>
            <div className="desk-card" style={{ marginBottom: 16 }}>
              <div className="desk-card-head">
                <h2>The first page is the hardest.</h2>
                <Link href="/dashboard/studio">Open studio →</Link>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="strip-art" src="/img/coffee-stack.webp" alt="A tall stack of books with a cup of coffee on top" loading="lazy" style={{ aspectRatio: "16 / 9" }} />
              <p className="small muted" style={{ marginTop: 12, lineHeight: 1.65 }}>
                Start with a cover, a manuscript and one honest description. You can save a draft and come back any time.
              </p>
            </div>
          </Reveal>
          <EmptyState
            title="The desk is clear."
            body="Start with a cover, a manuscript and one honest description. You can save a draft and come back any time."
            action={<Link href="/dashboard/books/new" className="btn"><Icon name="plus" size={15} /> Create your first book</Link>}
            mood="think"
          />
        </>
      ) : (
        <div className="stack" style={{ gap: 12 }}>
          {books.map((book, index) => (
            <Reveal key={book.id} delay={Math.min(index * 0.04, 0.2)}>
              <div className="author-row">
                <BookCover book={{ title: book.title, cover_file_id: book.cover_file_id, id: book.id }} size="sm" />
                <div style={{ minWidth: 0 }}>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <Link href={book.status === "published" ? `/books/${book.slug}` : `/dashboard/books/${book.id}`} className="serif" style={{ fontSize: 21, fontWeight: 500, lineHeight: 1.15 }}>
                      {book.title}
                    </Link>
                    <span className={`tag ${book.status === "published" ? "tag-good" : book.status === "unpublished" ? "tag-warn" : "tag-plain"}`}>
                      {book.status}
                    </span>
                    {book.is_free && <span className="tag tag-plain">Free</span>}
                  </div>
                  <div className="row wrap tiny muted" style={{ gap: 14, marginTop: 7 }}>
                    <span>{book.is_free ? "Free" : formatMoney(book.price_kobo)}</span>
                    <span>{book.sales} {book.sales === 1 ? "sale" : "sales"}</span>
                    <span>Test earnings {formatMoney(Number(book.revenue))}</span>
                    <span>Updated {new Date(book.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                    {!book.manuscript_file_id && <span style={{ color: "#933f31" }}>No manuscript</span>}
                  </div>
                </div>
                <div className="row wrap" style={{ gap: 6, alignItems: "center" }}>
                  <Link href={`/dashboard/books/${book.id}`} className="btn btn-ghost btn-sm">
                    <Icon name="edit" size={14} /> Edit
                  </Link>
                  {book.status === "published" && (
                    <Link href={`/books/${book.slug}`} className="icon-btn" aria-label="View public page" target="_blank">
                      <Icon name="eye" size={15} />
                    </Link>
                  )}
                  <BookActions id={book.id} status={book.status} hasManuscript={Boolean(book.manuscript_file_id)} />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      <div className="notice" style={{ marginTop: 22 }}>
        <Icon name="shield" size={16} />
        <div>
          <b>Your drafts stay private.</b> Only you can read, edit or download an unpublished manuscript. Publishing makes the cover, description and samples public.
        </div>
      </div>
    </>
  );
}
