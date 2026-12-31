import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { hasBookAccess } from "@/lib/orders";
import { chapterList } from "@/lib/books";
import { extractBookChapters } from "@/lib/bookText";
import { readPrivateBlob } from "@/lib/blob";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Return the readable chapters of a book for a reader with access.
 * Pasted chapters come first. If none were pasted, the uploaded manuscript
 * (TXT, RTF, DOCX, EPUB, DOC) is extracted and returned as chapters so the
 * whole book can be read inside BookVerse.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Book not found." }, { status: 404 });
  const user = await getCurrentUser();
  const books = await query<{
    id: string;
    author_id: string;
    status: string;
    is_free: boolean;
    price_kobo: number;
    chapters: unknown;
    manuscript_file_id: string | null;
    manuscript_name: string;
    allow_download: boolean;
  }>(
    `select id, author_id, status, is_free, price_kobo, chapters, manuscript_file_id, manuscript_name, allow_download
     from books where id = $1`,
    [id],
  );
  const book = books[0];
  if (!book) return Response.json({ error: "Book not found." }, { status: 404 });
  if (book.status !== "published" && book.author_id !== user?.id) {
    return Response.json({ error: "Book not found." }, { status: 404 });
  }
  const access = await hasBookAccess(user?.id, book);
  if (!access) return Response.json({ error: "Get this book to read the full text." }, { status: 403 });

  const pasted = chapterList(book.chapters);
  if (pasted.length > 0) {
    return Response.json({ ok: true, source: "chapters", chapters: pasted, allowDownload: Boolean(book.allow_download) });
  }
  if (!book.manuscript_file_id) {
    return Response.json({ error: "This book has no readable text yet." }, { status: 404 });
  }

  const files = await query<{
    mime: string;
    name: string;
    data: Uint8Array | Buffer | null;
    pathname: string | null;
    storage: string;
  }>("select mime, name, data, pathname, storage from files where id = $1", [book.manuscript_file_id]);
  const file = files[0];
  if (!file) return Response.json({ error: "The manuscript file is missing." }, { status: 404 });

  let bytes: Uint8Array;
  if (file.storage === "blob" && file.pathname) {
    const blob = await readPrivateBlob(file.pathname).catch(() => null);
    if (!blob) return Response.json({ error: "The manuscript file is missing." }, { status: 404 });
    bytes = new Uint8Array(await new Response(blob.stream).arrayBuffer());
  } else {
    bytes = new Uint8Array(file.data ?? new Uint8Array());
  }

  const chapters = extractBookChapters(file.mime, book.manuscript_name || file.name || "", bytes);
  if (!chapters || chapters.length === 0) {
    return Response.json(
      {
        error:
          file.mime === "application/pdf"
            ? "PDF files open in the PDF viewer."
            : "This file could not be read as text. The author can paste chapters under Read inside BookVerse, or allow downloads.",
        code: "unreadable",
        allowDownload: Boolean(book.allow_download),
      },
      { status: 415 },
    );
  }
  return Response.json({ ok: true, source: "file", chapters, allowDownload: Boolean(book.allow_download) });
}
