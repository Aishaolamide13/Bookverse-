import { newId, query } from "@/lib/db";
import { guard, handleError, json, readJson, assertSameOrigin } from "@/lib/http";
import { requireUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireUser();
    const conversations = await query<{ id: string; title: string; created_at: string; updated_at: string; count: number }>(
      `select c.id, c.title, c.created_at, c.updated_at,
        (select count(*) from ai_messages m where m.conversation_id = c.id)::int as count
       from ai_conversations c where c.user_id = $1 order by c.updated_at desc limit 50`,
      [user.id],
    );
    return json({ ok: true, conversations });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await guard(req, "chat-new", 30, 3600);
    const body = await readJson<{ title?: string }>(req);
    const title = (body.title || "New chat").toString().slice(0, 80).trim() || "New chat";
    const id = newId();
    await query("insert into ai_conversations (id, user_id, title) values ($1,$2,$3)", [id, user.id, title]);
    return json({ ok: true, conversation: { id, title, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), count: 0 } }, 201);
  } catch (error) {
    return handleError(error);
  }
}
