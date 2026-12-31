import { query } from "@/lib/db";
import { guard, handleError, json, ApiError, cleanText, optionalText, oneOf } from "@/lib/http";
import { storeBlobFile, storeFile } from "@/lib/uploads";
import { parsePriceInput } from "@/lib/money";
import { GENRES } from "@/lib/constants";
import { chapterList, publishProblems } from "@/lib/books";

export const runtime = "nodejs";

async function ownBook(id: string, userId: string) {
  const rows = await query<{
    id: string;
    author_id: string;
    title: string;
    manuscript_file_id: string | null;
    description: string;
    status: string;
  }>("select id, author_id, title, manuscript_file_id, description, status from books where id = $1", [id]);
  if (!rows.length) throw new ApiError("Book not found.", 404);
  if (rows[0].author_id !== userId) throw new ApiError("This book belongs to another author.", 403);
  return rows[0];
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req);
    const { id } = await params;
    const rows = await query(
      `select id, title, slug, subtitle, description, genre, tags, language, price_kobo, is_free, status, pages,
        cover_file_id, manuscript_file_id, manuscript_name, samples, created_at, updated_at
       from books where id = $1 and author_id = $2`,
      [id, user.id],
    );
    if (!rows.length) throw new ApiError("Book not found.", 404);
    return json({ ok: true, book: rows[0] });
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "book-update", 40, 3600);
    const { id } = await params;
    const book = await ownBook(id, user.id);
    const form = await req.formData();

    const updates: string[] = [];
    const values: unknown[] = [];
    const set = (sql: string, value: unknown) => {
      values.push(value);
      updates.push(`${sql} = $${values.length}`);
    };

    if (form.has("title")) set("title", cleanText(form.get("title"), 160, "Title"));
    if (form.has("description")) {
      const d = cleanText(form.get("description"), 8000, "Description");
      if (d.length < 30) throw new ApiError("Add a description of at least 30 characters.");
      set("description", d);
    }
    if (form.has("subtitle")) set("subtitle", optionalText(form.get("subtitle"), 200));
    if (form.has("genre")) {
      const genre = cleanText(form.get("genre"), 60, "Genre");
      if (!(GENRES as readonly string[]).includes(genre)) throw new ApiError("Choose a genre from the list.");
      set("genre", genre);
    }
    if (form.has("language")) set("language", optionalText(form.get("language"), 40) || "English");
    if (form.has("pages")) set("pages", Math.max(0, Math.min(5000, Number(form.get("pages") || 0))));
    if (form.has("tags")) {
      const tags = (optionalText(form.get("tags"), 200) || "").split(",").map((t) => t.trim().slice(0, 30)).filter(Boolean).slice(0, 8);
      set("tags", tags);
    }
    if (form.has("is_free")) {
      const isFree = form.get("is_free") === "true" || form.get("is_free") === "on";
      set("is_free", isFree);
      set("price_kobo", isFree ? 0 : parsePriceInput(form.get("price")));
      if (!isFree && parsePriceInput(form.get("price")) < 100_00) throw new ApiError("Set a price of at least ₦100, or make the book free.");
    }
    if (form.has("samples")) {
      let samples: { title: string; content: string }[] = [];
      try {
        const parsed = JSON.parse(String(form.get("samples") || "[]"));
        if (Array.isArray(parsed)) {
          samples = parsed.slice(0, 6).map((s) => ({
            title: typeof s?.title === "string" ? s.title.slice(0, 120) : "Sample chapter",
            content: typeof s?.content === "string" ? s.content.slice(0, 30000) : "",
          })).filter((s) => s.content.trim());
        }
      } catch {
        throw new ApiError("Sample chapters are not valid.");
      }
      set("samples", JSON.stringify(samples));
    }
    if (form.has("chapters")) {
      let chapters: { title: string; content: string }[] = [];
      try {
        chapters = chapterList(JSON.parse(String(form.get("chapters") || "[]")));
      } catch {
        throw new ApiError("Chapters are not valid.");
      }
      set("chapters", JSON.stringify(chapters));
    }
    if (form.has("allow_download")) {
      set("allow_download", form.get("allow_download") === "true" || form.get("allow_download") === "on");
    }

    const cover = form.get("cover");
    if (cover instanceof File && cover.size > 0) {
      const file = await storeFile({ file: cover, ownerId: user.id, kind: "cover" });
      if (file) set("cover_file_id", file.id);
    }
    const blobPath = form.get("manuscript_pathname");
    if (typeof blobPath === "string" && blobPath.trim()) {
      const file = await storeBlobFile({
        ownerId: user.id,
        pathname: blobPath,
        name: typeof form.get("manuscript_name") === "string" ? String(form.get("manuscript_name")) : "manuscript",
        size: Number(form.get("manuscript_size") || 0),
      });
      if (file) {
        set("manuscript_file_id", file.id);
        set("manuscript_name", file.name);
      }
    }
    const manuscript = form.get("manuscript");
    if (manuscript instanceof File && manuscript.size > 0) {
      const file = await storeFile({ file: manuscript, ownerId: user.id, kind: "manuscript" });
      if (file) {
        set("manuscript_file_id", file.id);
        set("manuscript_name", file.name);
      }
    }

    if (!updates.length) throw new ApiError("Nothing to update.");
    values.push(id);
    await query(`update books set ${updates.join(", ")}, updated_at = now() where id = $${values.length}`, values);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "book-status", 40, 3600);
    const { id } = await params;
    const book = await ownBook(id, user.id);
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    const action = oneOf(body.action, ["publish", "unpublish", "draft"] as const, "Action");

    if (action === "publish") {
      if (user.email_verified === false) {
        throw new ApiError("Confirm your email address before publishing. Open the notice at the top of your dashboard to get the link.");
      }
      const rows = await query<{ title: string; description: string; cover_file_id: string | null; manuscript_file_id: string | null; samples: unknown }>(
        "select title, description, cover_file_id, manuscript_file_id, samples from books where id = $1",
        [id],
      );
      const problems = publishProblems(rows[0] ?? {});
      if (problems.length) throw new ApiError(`Before you can publish: ${problems.join(" ")}`);
      await query("update books set status = 'published', published_at = coalesce(published_at, now()), updated_at = now() where id = $1", [id]);
    } else if (action === "unpublish") {
      await query("update books set status = 'unpublished', updated_at = now() where id = $1", [id]);
    } else {
      await query("update books set status = 'draft', updated_at = now() where id = $1", [id]);
    }
    return json({ ok: true, status: action === "publish" ? "published" : action === "unpublish" ? "unpublished" : "draft" });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "book-delete", 20, 3600);
    const { id } = await params;
    await ownBook(id, user.id);
    const paid = await query<{ n: number }>("select count(*)::int as n from orders where book_id = $1 and status = 'paid'", [id]);
    if ((paid[0]?.n ?? 0) > 0) {
      throw new ApiError("This book has paid readers, so it cannot be deleted. Unpublish it instead.");
    }
    await query("update books set cover_file_id = null, manuscript_file_id = null where id = $1", [id]);
    await query("delete from books where id = $1", [id]);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
