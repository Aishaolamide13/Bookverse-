import { query } from "@/lib/db";
import { guard, handleError, json } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "notif-read", 40, 600);
    const body = (await req.json().catch(() => ({}))) as { id?: string };
    if (body.id) {
      await query("update notifications set read_at = now() where id = $1 and user_id = $2 and read_at is null", [body.id, user.id]);
    } else {
      await query("update notifications set read_at = now() where user_id = $1 and read_at is null", [user.id]);
    }
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
