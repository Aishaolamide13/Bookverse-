import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { readPrivateBlob } from "@/lib/blob";
import { hasBookAccess } from "@/lib/orders";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const wantsDownload = new URL(req.url).searchParams.get("download") === "1";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });

  const files = await query<{
    id: string;
    mime: string;
    name: string;
    kind: string;
    owner_id: string | null;
    data: Uint8Array | Buffer | null;
    pathname: string | null;
    storage: string;
  }>(
    "select id, mime, name, kind, owner_id, data, pathname, storage from files where id = $1",
    [id],
  );
  const file = files[0];
  if (!file) return new Response("Not found", { status: 404 });

  const user = await getCurrentUser();
  let allowed = false;

  const coverBooks = await query<{ id: string; author_id: string; is_free: boolean; status: string; price_kobo: number }>(
    "select id, author_id, is_free, status, price_kobo from books where cover_file_id = $1",
    [id],
  );
  if (coverBooks.length) {
    allowed = coverBooks.some((b) => b.status === "published" || b.author_id === user?.id);
  }

  if (!allowed && (file.kind === "studio" || file.kind === "cover") && user && file.owner_id === user.id) {
    allowed = true;
  }

  if (!allowed && file.kind === "avatar") {
    const avatarOf = await query("select 1 from users where avatar_file_id = $1", [id]);
    allowed = avatarOf.length > 0;
  }

  // Mimo mascot images and animations are public brand assets.
  if (file.kind === "mimo") allowed = true;

  let downloadAllowed = false;
  let ownsFile = Boolean(user && file.owner_id === user.id);
  if (!allowed) {
    if (file.kind === "manuscript") {
      const books = await query<{ id: string; author_id: string; is_free: boolean; status: string; price_kobo: number; allow_download: boolean }>(
        `select id, author_id, is_free, status, price_kobo, allow_download from books
         where manuscript_file_id = $1 and status = 'published'`,
        [id],
      );
      for (const book of books) {
        if (user && book.author_id === user.id) {
          allowed = true;
          ownsFile = true;
          downloadAllowed = true;
          break;
        }
        if (await hasBookAccess(user?.id, book)) {
          allowed = true;
          // The author decides whether readers may download the file.
          downloadAllowed = downloadAllowed || Boolean(book.allow_download);
        }
      }
    }
  }

  if (!allowed) return new Response("You do not have access to this file.", { status: 403 });

  if (file.kind === "manuscript" && wantsDownload && !downloadAllowed && !ownsFile) {
    return new Response("The author has not allowed downloads for this book. Read it inside BookVerse instead.", { status: 403 });
  }

  const disposition = file.kind === "manuscript" ? (wantsDownload || downloadAllowed ? "attachment" : "inline") : "inline";
  const safeName = file.name.replace(/["\\\r\n]/g, "").slice(0, 180);

  if (file.storage === "blob" && file.pathname) {
    const blob = await readPrivateBlob(file.pathname).catch(() => null);
    if (!blob) return new Response("Not found", { status: 404 });
    return new Response(blob.stream, {
      headers: {
        "Content-Type": file.mime,
        "Content-Disposition": `${disposition}; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  }

  const body = new Uint8Array(file.data ?? new Uint8Array());
  return new Response(body, {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(body.byteLength),
      "Content-Disposition": `${disposition}; filename="${safeName}"`,
      "Cache-Control": file.kind === "manuscript" ? "private, no-store" : "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
