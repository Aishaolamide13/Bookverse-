import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { hasBookAccess } from "@/lib/orders";
import { viewerCurrency } from "@/lib/geo";
import { ReaderClient } from "./ReaderClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reader" };

export default async function ReadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const rows = await query<{
    id: string;
    title: string;
    slug: string;
    author_id: string;
    author_name: string;
    is_free: boolean;
    price_kobo: number;
    status: string;
    samples: { title: string; content: string }[];
    manuscript_file_id: string | null;
    manuscript_name: string;
    pages: number;
  }>(
    `select b.id, b.title, b.slug, b.author_id, coalesce(u.pen_name, u.name) as author_name, b.is_free, b.price_kobo,
       b.status, b.samples, b.manuscript_file_id, b.manuscript_name, b.pages
     from books b join users u on u.id = b.author_id where b.id = $1`,
    [id],
  );
  const book = rows[0];
  if (!book) notFound();
  const currency = await viewerCurrency();
  const isOwner = user?.id === book.author_id;
  if (book.status !== "published" && !isOwner) notFound();

  const access = await hasBookAccess(user?.id, book);
  const samples = Array.isArray(book.samples) ? book.samples : [];
  if (!access && samples.length === 0) {
    redirect(`/books/${book.slug}`);
  }

  const progress = user
    ? await query<{ percent: number; chapter: number }>(
        "select percent, chapter from reading_progress where user_id = $1 and book_id = $2",
        [user.id, book.id],
      )
    : [];

  return (
    <ReaderClient
      book={{
        id: book.id,
        title: book.title,
        slug: book.slug,
        authorName: book.author_name,
        isFree: book.is_free,
        priceKobo: book.price_kobo,
        currency,
        pages: book.pages,
        manuscriptFileId: access ? book.manuscript_file_id : null,
        manuscriptName: book.manuscript_name,
        samples,
      }}
      access={access}
      signedIn={Boolean(user)}
      initialPercent={progress[0]?.percent ?? 0}
      initialChapter={progress[0]?.chapter ?? 0}
    />
  );
}
