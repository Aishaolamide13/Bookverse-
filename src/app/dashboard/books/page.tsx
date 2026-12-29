import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BookCover } from "@/components/BookCover";
import { EmptyState } from "@/components/Ui";
import { Icon } from "@/components/Icon";
import { formatMoney } from "@/lib/money";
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

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Author desk</div>
          <h1>My books</h1>
          <p className="muted" style={{ marginTop: 6 }}>{books.length} {books.length === 1 ? "book" : "books"} · {published} published</p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link href="/dashboard/wallet" className="btn btn-ghost btn-sm"><Icon name="wallet" size={14} /> Earnings</Link>
          <Link href="/dashboard/books/new" className="btn btn-sm"><Icon name="plus" size={15} /> New book</Link>
        </div>
      </div>

      {books.length === 0 ? (
        <EmptyState
          title="The desk is clear."
          body="Start with a cover, a manuscript and one honest description. You can save a draft and come back any time."
          action={<Link href="/dashboard/books/new" className="btn"><Icon name="plus" size={15} /> Create your first book</Link>}
          mood="think"
        />
      ) : (
        <div className="stack" style={{ gap: 14 }}>
          {books.map((book) => (
            <div key={book.id} className="card card-pad book-row" style={{ display: "grid", gridTemplateColumns: "92px minmax(0,1fr) auto", gap: 18, alignItems: "center" }}>
              <BookCover book={{ title: book.title, cover_file_id: book.cover_file_id, id: book.id }} size="sm" />
              <div style={{ minWidth: 0 }}>
                <div className="row wrap" style={{ gap: 8 }}>
                  <Link href={book.status === "published" ? `/books/${book.slug}` : `/dashboard/books/${book.id}`} className="serif" style={{ fontSize: 21, fontWeight: 500 }}>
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
              <div className="row book-row-actions" style={{ gap: 6, alignItems: "flex-start" }}>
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
