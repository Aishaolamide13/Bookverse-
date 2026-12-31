import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { EmptyState } from "@/components/Ui";
import { localPrice } from "@/lib/currency";
import { viewerCurrency } from "@/lib/geo";
import { CountUp, Reveal } from "@/components/Motion";
import { MimoSignal } from "@/components/mimo/MimoSignal";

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
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <Reveal>
        <section className="desk-banner">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="desk-banner-art" src="/img/library-wall.webp" alt="" aria-hidden="true" fetchPriority="high" />
          <div className="desk-banner-top">
            <div style={{ minWidth: 0 }}>
              <div className="eyebrow">Reader&rsquo;s room</div>
              <h1>
                My <em>library</em>
              </h1>
              <p>Every book you own stays here for life. Your place is saved, so you can close the book and come back.</p>
            </div>
            <div className="desk-banner-actions">
              <Link href="/discover" className="btn btn-gold btn-sm"><Icon name="search" size={15} /> Find more books</Link>
            </div>
          </div>
          <div className="desk-banner-meta">
            <span className="desk-chip"><i /> {purchased.length} owned</span>
            <span className="desk-chip"><i /> {listed.length} on the reading list</span>
            {continuing.length > 0 && <span className="desk-chip"><i /> {continuing.length} open now</span>}
          </div>
        </section>
      </Reveal>

      {purchased.length === 0 && listed.length === 0 ? (
        <>
          <MimoSignal event="empty_library" once="library-empty" />
          <Reveal>
            <div className="desk-card" style={{ marginBottom: 16 }}>
              <div className="desk-card-head">
                <h2>{firstName}, this shelf is ready.</h2>
                <Link href="/welcome">Take the tour →</Link>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="strip-art" src="/img/book-ladder.webp" alt="A reader climbing a ladder up a tower of books" loading="lazy" />
              <p className="small muted" style={{ marginTop: 12, lineHeight: 1.65 }}>
                Free samples are open to everyone. Buy a book and it stays here for life, with your place saved by chapter.
              </p>
            </div>
          </Reveal>
          <EmptyState
            title="Your library is ready for its first book."
            body="Browse the shelf, read a sample, and add the ones you love to your reading list."
            action={<Link href="/discover" className="btn">Browse the shelf</Link>}
            mood="happy"
          />
        </>
      ) : (
        <div className="stack" style={{ gap: 26 }}>
          {continuing.length > 0 && (
            <Reveal>
              <section>
                <div className="desk-card-head">
                  <h2>Continue reading</h2>
                  <span className="tiny muted">{continuing.length} in progress</span>
                </div>
                <div className="grid grid-2" style={{ gap: 12 }}>
                  {continuing.map((book) => (
                    <Link key={book.id} href={`/read/${book.id}`} className="continue-card">
                      <BookCover book={book} size="xs" />
                      <div className="continue-meta">
                        <b>{book.title}</b>
                        <em>{book.author_name}</em>
                        <div className="meter" style={{ marginTop: 9 }}><span style={{ width: `${book.percent}%` }} /></div>
                        <div className="spread tiny muted" style={{ marginTop: 5 }}>
                          <span>{book.percent}% read</span>
                          <span>Keep going →</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {purchased.length > 0 && (
            <Reveal delay={0.05}>
              <section>
                <div className="library-bar">
                  <span>Your books · lifetime access</span>
                  <span className="tag tag-good"><Icon name="check" size={12} /> <CountUp value={purchased.length} fallback="0" /> owned</span>
                </div>
                <div className="library-grid">
                  {purchased.map((book) => (
                    <Link key={book.id} href={`/read/${book.id}`} className="library-book">
                      <BookCover book={book} size="md" />
                      <div className="library-book-meta">
                        <div className="library-book-title">{book.title}</div>
                        <div className="library-book-author">{book.author_name}</div>
                        <div className="meter" style={{ marginTop: 8 }}><span style={{ width: `${book.percent}%` }} /></div>
                        <div className="tiny muted" style={{ marginTop: 5 }}>{book.percent > 0 ? `${book.percent}% read` : "Not started"}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {listed.length > 0 && (
            <Reveal delay={0.1}>
              <section>
                <div className="desk-card-head">
                  <h2>Reading list</h2>
                  <Link href="/discover">Add more →</Link>
                </div>
                <div className="grid grid-3" style={{ gap: 12 }}>
                  {listed.map((book) => (
                    <div key={book.id} className="reading-list-card">
                      <BookCover book={book} size="xs" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Link href={`/books/${book.slug}`} className="serif" style={{ fontSize: 17, display: "block", lineHeight: 1.22 }}>{book.title}</Link>
                        <div className="tiny muted" style={{ marginTop: 3 }}>{book.author_name}</div>
                        <div className="row" style={{ marginTop: 8, gap: 6, flexWrap: "wrap" }}>
                          <span className="tag" style={{ fontSize: 10.5 }}>{book.is_free ? "Free" : localPrice(book.price_kobo, currency)}</span>
                          <Link href={`/books/${book.slug}`} className="btn btn-sm btn-ghost" style={{ padding: "4px 10px", fontSize: 11 }}>View</Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </Reveal>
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
