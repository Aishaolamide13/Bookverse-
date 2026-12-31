import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { BookForm, type BookForForm } from "@/components/BookForm";
import { Icon } from "@/components/Icon";
import { blobConfigured } from "@/lib/blob";
import { BookActions } from "../BookActions";

export const metadata = { title: "Edit book" };
export const dynamic = "force-dynamic";

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query<BookForForm & { slug: string }>(
    `select id, title, subtitle, description, genre, tags, language, price_kobo, is_free, pages, samples,
       chapters, allow_download, cover_file_id, manuscript_file_id, manuscript_name, status, slug
     from books where id = $1 and author_id = $2`,
    [id, user.id],
  );
  const book = rows[0];
  if (!book) notFound();

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Editing</div>
          <h1 style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {book.title}
            <span className={`tag ${book.status === "published" ? "tag-good" : "tag-plain"}`}>{book.status}</span>
          </h1>
        </div>
        <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
          <Link href="/dashboard/books" className="btn btn-ghost btn-sm">All books</Link>
          {book.status === "published" ? (
            <Link href={`/books/${book.slug}`} className="btn btn-paper btn-sm" target="_blank"><Icon name="eye" size={14} /> View</Link>
          ) : (
            <span className="tag tag-plain"><Icon name="lock" size={12} /> Draft preview private</span>
          )}
          <BookActions id={book.id} status={book.status} hasManuscript={Boolean(book.manuscript_file_id)} />
        </div>
      </div>
      <BookForm
        book={{
          ...book,
          samples: (book.samples as unknown as { title: string; content: string }[]) ?? [],
          chapters: (book.chapters as unknown as { title: string; content: string }[]) ?? [],
        }}
        ownerId={user.id}
        blobUploads={blobConfigured()}
      />
    </>
  );
}
