import { query } from "@/lib/db";
import { guard, handleError, json } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "club-join", 30, 600);
    const { id } = await params;
    const club = await query("select id from clubs where id = $1", [id]);
    if (!club.length) return json({ ok: false, error: "Club not found." }, 404);
    const member = await query("select 1 from club_members where club_id = $1 and user_id = $2", [id, user.id]);
    if (member.length) {
      await query("delete from club_members where club_id = $1 and user_id = $2", [id, user.id]);
      return json({ ok: true, joined: false });
    }
    await query("insert into club_members (club_id, user_id) values ($1,$2)", [id, user.id]);
    return json({ ok: true, joined: true });
  } catch (error) {
    return handleError(error);
  }
}
