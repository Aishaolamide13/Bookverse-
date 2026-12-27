import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, cleanText } from "@/lib/http";
import { notify } from "@/lib/notify";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "message-send", 60, 600);
    const body = await req.json().catch(() => ({})) as { threadId?: string; body?: string };
    const threadId = String(body.threadId ?? "");
    const text = cleanText(body.body, 4000, "Message");

    const threads = await query<{ id: string; user_a: string; user_b: string }>(
      "select id, user_a, user_b from message_threads where id = $1",
      [threadId],
    );
    const thread = threads[0];
    if (!thread) throw new ApiError("Conversation not found.", 404);
    if (thread.user_a !== user.id && thread.user_b !== user.id) throw new ApiError("This conversation is not yours.", 403);
    const other = thread.user_a === user.id ? thread.user_b : thread.user_a;

    await query("insert into messages (id, thread_id, sender_id, body) values ($1,$2,$3,$4)", [newId(), threadId, user.id, text]);
    await query("update message_threads set last_message_at = now() where id = $1", [threadId]);
    await notify(query, {
      userId: other,
      kind: "message",
      title: `Message from ${user.name}`,
      body: text.slice(0, 120),
      href: `/dashboard/messages/${threadId}`,
    });
    return json({ ok: true }, 201);
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await guard(req, "thread-start", 15, 3600);
    const body = await req.json().catch(() => ({})) as { recipientId?: string; subject?: string; body?: string };
    const recipientId = String(body.recipientId ?? "");
    const text = cleanText(body.body, 4000, "Message");
    const subject = (body.subject ?? "A BookVerse conversation").toString().slice(0, 120);
    if (recipientId === user.id) throw new ApiError("You cannot message yourself.");
    const recipient = await query("select id, name from users where id = $1", [recipientId]);
    if (!recipient.length) throw new ApiError("That member was not found.", 404);

    const existing = await query<{ id: string }>(
      `select id from message_threads where
       ((user_a = $1 and user_b = $2) or (user_a = $2 and user_b = $1)) limit 1`,
      [user.id, recipientId],
    );
    let threadId = existing[0]?.id;
    if (!threadId) {
      threadId = newId();
      await query("insert into message_threads (id, subject, user_a, user_b) values ($1,$2,$3,$4)", [threadId, subject, user.id, recipientId]);
    }
    await query("insert into messages (id, thread_id, sender_id, body) values ($1,$2,$3,$4)", [newId(), threadId, user.id, text]);
    await query("update message_threads set last_message_at = now() where id = $1", [threadId]);
    await notify(query, {
      userId: recipientId,
      kind: "message",
      title: `Message from ${user.name}`,
      body: text.slice(0, 120),
      href: `/dashboard/messages/${threadId}`,
    });
    return json({ ok: true, threadId }, 201);
  } catch (error) {
    return handleError(error);
  }
}
