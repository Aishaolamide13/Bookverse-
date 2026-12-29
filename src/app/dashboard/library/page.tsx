import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { EmptyState } from "@/components/Ui";
import { localPrice } from "@/lib/currency";
import { viewerCurrency } from "@/lib/geo";

export const metadata = { title: "My library" };
export const dynamic = "force-dynamic";

type LibraryBook = {
  id: string;
  title: string;
  slug: string;
  cover_file_id: string | null;
  author_name: string;
  is_free: boolean;
  price_kobo: number;
  percent: number;
  chapter: number;
  paid_at: string | null;
  in_list: boolean;
};

export default async function LibraryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const currency = await viewerCurrency();

  const purchased = await query<LibraryBook>(
    `select b.id, b.title, b.slug, b.cover_file_id, coalesce(u.pen_name, u.name) as author_name,
       b.is_free, b.price_kobo, o.paid_at,
       coalesce(rp.percent, 0) as percent, coalesce(rp.chapter, 0) as chapter,
       exists(select 1 from reading_list rl where rl.user_id = $1 and rl.book_id = b.id) as in_list
     from orders o join books b on b.id = o.book_id join users u on u.id = b.author_id
     left join reading_progress rp on rp.book_id = b.id and rp.user_id = $1
     where o.buyer_id = $1 and o.status = 'paid'
     order by o.paid_at desc`,
    [user.id],
  );

  const listed = await query<LibraryBook>(
    `select b.id, b.title, b.slug, b.cover_file_id, coalesce(u.pen_name, u.name) as author_name,
       b.is_free, b.price_kobo, null::timestamptz as paid_at,
       coalesce(rp.percent, 0) as percent, coalesce(rp.chapter, 0) as chapter,
       true as in_list
     from reading_list rl join books b on b.id = rl.book_id join users u on u.id = b.author_id
     left join reading_progress rp on rp.book_id = b.id and rp.user_id = $1
     where rl.user_id = $1 and b.status = 'published'
       and not exists (select 1 from orders o where o.buyer_id = $1 and o.book_id = b.id and o.status = 'paid')
     order by rl.created_at desc`,
    [user.id],
  );

  const continuing = purchased.filter((b) => b.percent > 0 && b.percent < 100);

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Reader's room</div>
          <h1>My library</h1>
          <p className="muted" style={{ marginTop: 6 }}>{purchased.length} owned · {listed.length} on your reading list</p>
        </div>
        <Link href="/discover" className="btn btn-sm"><Icon name="search" size={15} /> Find more books</Link>
      </div>

      {purchased.length === 0 && listed.length === 0 ? (
        <EmptyState
          title="Your library is ready for its first book."
          body="Free samples are open to everyone. Buy a book and it stays here for life."
          action={<Link href="/discover" className="btn">Browse the shelf</Link>}
          mood="happy"
        />
      ) : (
        <div className="stack" style={{ gap: 26 }}>
          {continuing.length > 0 && (
            <section>
              <div className="spread" style={{ marginBottom: 12 }}>
                <h2 style={{ fontSize: 23 }}>Continue reading</h2>
                <span className="tiny muted">{continuing.length} in progress</span>
              </div>
              <div className="grid grid-2" style={{ gap: 14 }}>
                {continuing.map((book) => (
                  <Link key={book.id} href={`/read/${book.id}`} className="card card-pad card-hover row" style={{ gap: 14, alignItems: "flex-start" }}>
                    <BookCover book={book} size="sm" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="serif" style={{ fontSize: 19 }}>{book.title}</div>
                      <div className="tiny muted">{book.author_name}</div>
                      <div className="meter" style={{ marginTop: 10 }}><span style={{ width: `${book.percent}%` }} /></div>
                      <div className="spread tiny muted" style={{ marginTop: 5 }}>
                        <span>{book.percent}% read</span>
                        <span>Keep going →</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {purchased.length > 0 && (
            <section>
              <div className="spread" style={{ marginBottom: 12 }}>
                <h2 style={{ fontSize: 23 }}>Your books</h2>
                <span className="tag tag-good"><Icon name="check" size={12} /> Lifetime access</span>
              </div>
              <div className="grid grid-4" style={{ gap: 24 }}>
                {purchased.map((book) => (
                  <Link key={book.id} href={`/read/${book.id}`} className="shelf-item">
                    <BookCover book={book} size="lg" />
                    <div className="shelf-meta">
                      <div className="shelf-title">{book.title}</div>
                      <div className="shelf-author">{book.author_name}</div>
                      <div className="meter" style={{ marginTop: 8 }}><span style={{ width: `${book.percent}%` }} /></div>
                      <div className="tiny muted" style={{ marginTop: 5 }}>{book.percent > 0 ? `${book.percent}% read` : "Not started"}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {listed.length > 0 && (
            <section>
              <div className="spread" style={{ marginBottom: 12 }}>
                <h2 style={{ fontSize: 23 }}>Reading list</h2>
                <Link href="/discover" className="small" style={{ color: "var(--clay)" }}>Add more →</Link>
              </div>
              <div className="grid grid-3" style={{ gap: 14 }}>
                {listed.map((book) => (
                  <div key={book.id} className="card card-pad row" style={{ gap: 12, alignItems: "flex-start" }}>
                    <BookCover book={book} size="sm" />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link href={`/books/${book.slug}`} className="serif" style={{ fontSize: 18 }}>{book.title}</Link>
                      <div className="tiny muted">{book.author_name}</div>
                      <div className="row" style={{ marginTop: 8, gap: 6, flexWrap: "wrap" }}>
                        <span className="tag" style={{ fontSize: 10.5 }}>{book.is_free ? "Free" : localPrice(book.price_kobo, currency)}</span>
                        <Link href={`/books/${book.slug}`} className="btn btn-sm btn-ghost" style={{ padding: "4px 10px", fontSize: 11.5 }}>View</Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <div className="notice" style={{ marginTop: 24 }}>
        <Icon name="sparkles" size={16} />
        <div><b>Reading progress saves itself.</b> Percent is measured by chapter, so your place follows you between devices.</div>
      </div>
    </>
  );
}
