import { newId, query } from "@/lib/db";
import { guard, handleError, json, ApiError, cleanText } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "club-post", 20, 3600);
    const { id } = await params;
    const body = await req.json().catch(() => ({})) as { body?: string };
    const text = cleanText(body.body, 2000, "Post");
    const member = await query("select 1 from club_members where club_id = $1 and user_id = $2", [id, user.id]);
    if (!member.length) throw new ApiError("Join the club before posting.", 403);
    await query("insert into club_posts (id, club_id, user_id, body) values ($1,$2,$3,$4)", [newId(), id, user.id, text]);
    return json({ ok: true }, 201);
  } catch (error) {
    return handleError(error);
  }
}
