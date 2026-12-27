import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, readJson, assertSameOrigin } from "@/lib/http";
import { askGemini, GeminiError, geminiConfigured, type ChatTurn } from "@/lib/gemini";

type MessageRow = { id: string; role: "user" | "assistant"; content: string; created_at: string };

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await guard(req, "chat-send", 30, 60);
    const { id } = await params;
    const conversations = await query<{ id: string; title: string; user_id: string }>(
      "select id, title, user_id from ai_conversations where id = $1",
      [id],
    );
    const conversation = conversations[0];
    if (!conversation) throw new ApiError("Conversation not found.", 404);
    if (conversation.user_id !== user.id) throw new ApiError("This conversation belongs to another account.", 403);

    const body = await readJson<{ content?: string; regenerate?: boolean }>(req);
    const regenerate = body.regenerate === true;
    let userMessage: MessageRow | null = null;

    if (regenerate) {
      const last = await query<MessageRow>(
        "select id, role, content, created_at from ai_messages where conversation_id = $1 order by created_at desc limit 1",
        [id],
      );
      if (!last.length) throw new ApiError("There is nothing to regenerate yet.");
      if (last[0].role === "assistant") {
        await query("delete from ai_messages where id = $1", [last[0].id]);
      }
    } else {
      const content = (body.content || "").toString().trim();
      if (!content) throw new ApiError("Write a message first.");
      if (content.length > 8000) throw new ApiError("That message is too long. Keep it under 8,000 characters.");

      const recent = await query<MessageRow>(
        "select id, role, content, created_at from ai_messages where conversation_id = $1 order by created_at desc limit 2",
        [id],
      );
      const lastUser = recent.find((m) => m.role === "user");
      if (lastUser && lastUser.content.trim() === content && Date.now() - new Date(lastUser.created_at).getTime() < 10_000 && recent[0]?.role === "user") {
        throw new ApiError("That message was already sent. Wait for the reply, or retry it.", 409);
      }

      userMessage = {
        id: newId(),
        role: "user",
        content,
        created_at: new Date().toISOString(),
      };
      await query("insert into ai_messages (id, conversation_id, role, content) values ($1,$2,'user',$3)", [userMessage.id, id, content]);
      if (conversation.title === "New chat" || !conversation.title) {
        const title = content.replace(/\s+/g, " ").slice(0, 52) + (content.length > 52 ? "…" : "");
        await query("update ai_conversations set title = $1 where id = $2", [title, id]);
      }
      await query("update ai_conversations set updated_at = now() where id = $1", [id]);
    }

    if (!geminiConfigured()) {
      return json(
        {
          ok: false,
          error: "The writing assistant needs a Gemini API key. Add GEMINI_API_KEY to the server environment and restart BookVerse.",
          code: "unconfigured",
          userMessage,
          retryable: false,
        },
        503,
      );
    }

    const historyRows = await query<MessageRow>(
      "select id, role, content, created_at from ai_messages where conversation_id = $1 order by created_at desc limit 24",
      [id],
    );
    const turns: ChatTurn[] = historyRows.reverse().map((m) => ({ role: m.role, content: m.content }));
    if (!turns.some((t) => t.role === "user")) throw new ApiError("There is nothing to answer yet.");

    try {
      const reply = await askGemini(turns);
      const assistant: MessageRow = {
        id: newId(),
        role: "assistant",
        content: reply.text,
        created_at: new Date().toISOString(),
      };
      await query("insert into ai_messages (id, conversation_id, role, content) values ($1,$2,'assistant',$3)", [assistant.id, id, reply.text]);
      await query("update ai_conversations set updated_at = now() where id = $1", [id]);
      return json({ ok: true, userMessage, assistant, model: reply.model });
    } catch (error) {
      if (error instanceof GeminiError) {
        return json(
          { ok: false, error: error.message, code: error.code, userMessage, retryable: error.code !== "auth" && error.code !== "unconfigured" },
          error.code === "unconfigured" ? 503 : error.code === "quota" ? 429 : 502,
        );
      }
      throw error;
    }
  } catch (error) {
    return handleError(error);
  }
}
