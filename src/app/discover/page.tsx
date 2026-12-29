import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { BookCover } from "@/components/BookCover";
import { Icon } from "@/components/Icon";
import { EmptyState, Pagination, SectionHead, Stars } from "@/components/Ui";
import { listPublishedBooks, type PublicBook } from "@/lib/catalog";
import { GENRES } from "@/lib/constants";
import { localPrice } from "@/lib/currency";
import { viewerCurrency } from "@/lib/geo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Discover books" };

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; genre?: string; sort?: string; page?: string; free?: string }>;
}) {
  const sp = await searchParams;
  const currency = await viewerCurrency();
  const page = Math.max(1, Number(sp.page) || 1);
  let result: { books: PublicBook[]; total: number; pages: number } = { books: [], total: 0, pages: 1 };
  try {
    result = await listPublishedBooks({
      q: sp.q?.slice(0, 80),
      genre: sp.genre,
      sort: sp.sort,
      freeOnly: sp.free === "1",
      page,
      perPage: 12,
    });
  } catch {
    result = { books: [], total: 0, pages: 1 };
  }

  return (
    <>
      <SiteHeader />
      <main className="page" style={{ padding: "44px 0 80px" }}>
        <SectionHead
          eyebrow="The shelf"
          title="Find a story that stays."
          body="Search by title, author, tag or genre. Every paid book has a free sample before you pay."
        />

        <form className="card card-pad" action="/discover" method="get" style={{ marginBottom: 26 }}>
          <div className="grid" style={{ gridTemplateColumns: "minmax(0,2fr) 1fr 1fr auto", gap: 12, alignItems: "end" }}>
            <div className="field">
              <label className="label" htmlFor="q">Search</label>
              <div className="row" style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 13, color: "var(--muted)" }}><Icon name="search" size={17} /></span>
                <input id="q" name="q" defaultValue={sp.q ?? ""} className="input" style={{ paddingLeft: 40 }} placeholder="Title, author, tag…" />
              </div>
            </div>
            <div className="field">
              <label className="label" htmlFor="genre">Genre</label>
              <select id="genre" name="genre" defaultValue={sp.genre ?? ""} className="select">
                <option value="">All genres</option>
                {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="sort">Sort</label>
              <select id="sort" name="sort" defaultValue={sp.sort ?? "new"} className="select">
                <option value="new">Newest first</option>
                <option value="rating">Best rated</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </div>
            <button className="btn" type="submit">Show books</button>
          </div>
          <div className="row wrap" style={{ gap: 8, marginTop: 14 }}>
            <Link href="/discover?free=1" className={`tag ${sp.free === "1" ? "" : "tag-plain"}`}>Free reads</Link>
            {["Literary Fiction", "Romance", "Fantasy", "Business", "Poetry"].map((g) => (
              <Link key={g} href={`/discover?genre=${encodeURIComponent(g)}`} className={`tag ${sp.genre === g ? "" : "tag-plain"}`}>{g}</Link>
            ))}
          </div>
        </form>

        <div className="spread" style={{ marginBottom: 18 }}>
          <p className="small muted">
            {result.total} {result.total === 1 ? "book" : "books"}
            {sp.q ? ` for “${sp.q}”` : ""}
            {sp.genre ? ` in ${sp.genre}` : ""}
          </p>
          {(sp.q || sp.genre || sp.free || sp.sort) && <Link href="/discover" className="small muted">Clear filters</Link>}
        </div>

        {result.books.length === 0 ? (
          <EmptyState
            title="No books on that shelf yet."
            body="Try a different word, another genre, or clear the filters. New books arrive every week."
            action={<Link href="/discover" className="btn btn-ghost">Show all books</Link>}
            mood="think"
          />
        ) : (
          <div className="grid grid-4" style={{ gap: 30 }}>
            {result.books.map((book) => (
              <Link key={book.id} href={`/books/${book.slug}`} className="shelf-item">
                <BookCover book={book} size="lg" />
                <div className="shelf-meta">
                  <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div className="shelf-title">{book.title}</div>
                    <span className="tag" style={{ padding: "3px 9px", fontSize: 10.5, flex: "none" }}>
                      {book.is_free ? "Free" : localPrice(book.price_kobo, currency)}
                    </span>
                  </div>
                  <div className="shelf-author">by {book.author_name}</div>
                  <div className="row" style={{ marginTop: 6, gap: 8 }}>
                    <Stars rating={book.rating} count={book.review_count} />
                    <span className="tiny muted">· {book.genre}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <Pagination page={page} pages={result.pages} basePath="/discover" params={{ q: sp.q, genre: sp.genre, sort: sp.sort, free: sp.free }} />
      </main>
      <SiteFooter />
    </>
  );
}
