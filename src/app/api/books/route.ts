import { query, newId } from "@/lib/db";
import { guard, handleError, json, ApiError, cleanText, optionalText, rateLimit } from "@/lib/http";
import { storeBlobFile, storeFile } from "@/lib/uploads";
import { parsePriceInput } from "@/lib/money";
import { GENRES } from "@/lib/constants";
import { chapterList } from "@/lib/books";

export const runtime = "nodejs";

function parseSamples(raw: FormDataEntryValue | null) {
  if (typeof raw !== "string" || !raw.trim()) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new ApiError("Sample chapters are not valid.");
  }
  if (!Array.isArray(parsed)) return [];
  return parsed
    .slice(0, 6)
    .map((s) => ({
      title: typeof s?.title === "string" ? s.title.slice(0, 120) : "Sample chapter",
      content: typeof s?.content === "string" ? s.content.slice(0, 30000) : "",
    }))
    .filter((s) => s.content.trim().length > 0);
}

async function uniqueSlug(title: string) {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60) || "book";
  for (let i = 0; i < 6; i++) {
    const candidate = i === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 5)}`;
    const exists = await query("select 1 from books where slug = $1", [candidate]);
    if (!exists.length) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function POST(req: Request) {
  try {
    const user = await guard(req, "book-create", 10, 3600);
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 34 * 1024 * 1024) throw new ApiError("Upload is too large. Cover max 5 MB, manuscript max 25 MB.", 413);

    const form = await req.formData();
    const title = cleanText(form.get("title"), 160, "Title");
    const description = cleanText(form.get("description"), 8000, "Description");
    if (description.length < 30) throw new ApiError("Add a description of at least 30 characters.");
    const genre = cleanText(form.get("genre"), 60, "Genre");
    if (!(GENRES as readonly string[]).includes(genre)) throw new ApiError("Choose a genre from the list.");
    const subtitle = optionalText(form.get("subtitle"), 200);
    const language = optionalText(form.get("language"), 40) || "English";
    const pages = Math.max(0, Math.min(5000, Number(form.get("pages") || 0)));
    const isFree = form.get("is_free") === "true" || form.get("is_free") === "on";
    const price = isFree ? 0 : parsePriceInput(form.get("price"));
    if (!isFree && price < 100_00) throw new ApiError("Set a price of at least ₦100, or make the book free.");
    const tags = (optionalText(form.get("tags"), 200) || "")
      .split(",")
      .map((t) => t.trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 8);
    const samples = parseSamples(form.get("samples"));
    let chapters: { title: string; content: string }[] = [];
    if (form.has("chapters")) {
      try {
        chapters = chapterList(JSON.parse(String(form.get("chapters") || "[]")));
      } catch {
        throw new ApiError("Chapters are not valid.");
      }
    }
    const allowDownload = form.get("allow_download") === "true" || form.get("allow_download") === "on";

    const coverEntry = form.get("cover");
    const manuscriptEntry = form.get("manuscript");
    if (manuscriptEntry instanceof File && manuscriptEntry.size > 0) {
      // validated below
    }
    const cover = coverEntry instanceof File && coverEntry.size > 0 ? await storeFile({ file: coverEntry, ownerId: user.id, kind: "cover" }) : null;
    const blobPath = optionalText(form.get("manuscript_pathname"), 300);
    const manuscript =
      manuscriptEntry instanceof File && manuscriptEntry.size > 0
        ? await storeFile({ file: manuscriptEntry, ownerId: user.id, kind: "manuscript" })
        : blobPath
          ? await storeBlobFile({
              ownerId: user.id,
              pathname: blobPath,
              name: optionalText(form.get("manuscript_name"), 180) || "manuscript",
              size: Number(form.get("manuscript_size") || 0),
            })
          : null;

    const id = newId();
    const slug = await uniqueSlug(title);
    await query(
      `insert into books (id, author_id, title, slug, subtitle, description, genre, tags, language, cover_file_id,
        manuscript_file_id, manuscript_name, samples, chapters, allow_download, price_kobo, is_free, status, pages)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,'draft',$18)`,
      [id, user.id, title, slug, subtitle, description, genre, tags, language, cover?.id ?? null, manuscript?.id ?? null, manuscript?.name ?? "", JSON.stringify(samples), JSON.stringify(chapters), allowDownload, price, isFree, pages],
    );
    if (!user.roles.includes("author")) {
      await query("update users set roles = array_append(roles, 'author') where id = $1 and not ('author' = any(roles))", [user.id]);
    }
    return json({ ok: true, id, slug }, 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function GET(req: Request) {
  try {
    const user = await guard(req);
    const rows = await query(
      "select id, title, slug, status, price_kobo, is_free, cover_file_id, created_at, updated_at from books where author_id = $1 order by updated_at desc",
      [user.id],
    );
    return json({ ok: true, books: rows });
  } catch (error) {
    return handleError(error);
  }
}
