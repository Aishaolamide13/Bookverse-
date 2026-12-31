import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { formatMoney, humanDate } from "@/lib/money";
import { BookModeration } from "../AdminActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · Books" };

const FILTERS = [
  { key: "", label: "All" },
  { key: "published", label: "Live" },
  { key: "draft", label: "Draft" },
  { key: "suspended", label: "Suspended" },
];

export default async function AdminBooksPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { status = "" } = await searchParams;
  const rows = await query<{
    id: string; title: string; slug: string; status: string; genre: string; price_kobo: number; is_free: boolean;
    created_at: string; author_name: string; sales: number; review_count: number;
  }>(
    `select b.id, b.title, b.slug, b.status, b.genre, b.price_kobo, b.is_free, b.created_at,
       coalesce(u.pen_name, u.name) as author_name,
       (select count(*)::int from orders o where o.book_id = b.id and o.status = 'paid') as sales,
       (select count(*)::int from reviews r where r.book_id = b.id) as review_count
     from books b join users u on u.id = b.author_id
     where ($1 = '' or b.status = $1)
     order by b.created_at desc limit 80`,
    [status],
  ).catch(() => []);

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">Catalogue</span>
          <h1>Books</h1>
          <p>Every book, live and in draft. Taking a book down hides it from the shop. The record stays, and the action goes in the audit log.</p>
        </div>
      </div>
      <div className="adm-tabs">
        {FILTERS.map((f) => (
          <Link key={f.key} href={f.key ? `/admin/books?status=${f.key}` : "/admin/books"} className={(status || "") === f.key ? "on" : ""}>
            {f.label}
          </Link>
        ))}
      </div>
      <div className="adm-table-wrap">
        <table>
          <thead>
            <tr><th>Book</th><th>Shelf</th><th>Price</th><th>Sales</th><th>Notes</th><th>Added</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={8} className="adm-empty">No books in this filter.</td></tr>}
            {rows.map((b) => (
              <tr key={b.id}>
                <td>
                  <b>{b.title}</b>
                  <div className="adm-muted">{b.author_name}</div>
                </td>
                <td>{b.genre}</td>
                <td>{b.is_free ? "Free" : formatMoney(b.price_kobo)}</td>
                <td>{b.sales}</td>
                <td>{b.review_count}</td>
                <td className="adm-muted">{humanDate(b.created_at)}</td>
                <td>
                  {b.status === "published" && <span className="adm-pill">Live</span>}
                  {b.status === "suspended" && <span className="adm-pill adm-pill--ox">Suspended</span>}
                  {b.status !== "published" && b.status !== "suspended" && <span className="adm-pill adm-pill--muted">{b.status}</span>}
                </td>
                <td>
                  <div style={{ display: "grid", gap: 6 }}>
                    {b.status !== "draft" && <BookModeration bookId={b.id} status={b.status} />}
                    {b.status === "published" && (
                      <Link href={`/books/${b.slug}`} className="adm-muted" style={{ textDecoration: "underline" }}>View page</Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
