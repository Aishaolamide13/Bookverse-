import { query } from "@/lib/db";
import { requireAdminApi, logAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Moderation only: take a book off the shelf, or put it back. No edits to the ledger or text. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireAdminApi();
  if ("response" in gate) return gate.response;
  const { id } = await params;
  let body: { action?: string; reason?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const action = body.action;
  if (action !== "take_down" && action !== "restore") {
    return Response.json({ error: "Unknown action." }, { status: 400 });
  }
  const rows = await query<{ id: string; title: string; status: string }>(
    "select id, title, status from books where id = $1 limit 1",
    [id],
  );
  const book = rows[0];
  if (!book) return Response.json({ error: "Book not found." }, { status: 404 });

  if (action === "take_down") {
    await query("update books set status = 'suspended', updated_at = now() where id = $1", [id]);
  } else {
    if (book.status !== "suspended") return Response.json({ error: "Only a suspended book can be restored." }, { status: 409 });
    await query("update books set status = 'published', updated_at = now() where id = $1", [id]);
  }
  await logAdmin(gate.admin.id, action === "take_down" ? "book.take_down" : "book.restore", "book", id, {
    title: book.title,
    from: book.status,
    reason: String(body.reason || "").slice(0, 300),
  });
  return Response.json({ ok: true });
}
