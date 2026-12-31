import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { hasBookAccess } from "@/lib/orders";
import { chapterList, sampleList } from "@/lib/books";
import { viewerCurrency } from "@/lib/geo";
import { ReaderClient } from "./ReaderClient";
import "./reader.css";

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
    manuscript_mime: string | null;
    allow_download: boolean;
    chapters: unknown;
    pages: number;
  }>(
    `select b.id, b.title, b.slug, b.author_id, coalesce(u.pen_name, u.name) as author_name, b.is_free, b.price_kobo,
       b.status, b.samples, b.chapters, b.allow_download, b.manuscript_file_id, b.manuscript_name, b.pages,
       (select f.mime from files f where f.id = b.manuscript_file_id) as manuscript_mime
     from books b join users u on u.id = b.author_id where b.id = $1`,
    [id],
  );
  const book = rows[0];
  if (!book) notFound();
  const currency = await viewerCurrency();
  const isOwner = user?.id === book.author_id;
  if (book.status !== "published" && !isOwner) notFound();

  const access = await hasBookAccess(user?.id, book);
  const samples = sampleList(book.samples);
  const chapters = chapterList(book.chapters);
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
        manuscriptMime: book.manuscript_mime || "",
        allowDownload: Boolean(book.allow_download),
        samples,
        chapters,
      }}
      access={access}
      signedIn={Boolean(user)}
      initialPercent={progress[0]?.percent ?? 0}
      initialChapter={progress[0]?.chapter ?? 0}
    />
  );
}
