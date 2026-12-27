import { query } from "@/lib/db";
import { guard, handleError, json } from "@/lib/http";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await guard(req, "rsvp", 30, 600);
    const { id } = await params;
    const event = await query("select id from club_events where id = $1", [id]);
    if (!event.length) return json({ ok: false, error: "Event not found." }, 404);
    const existing = await query("select 1 from club_event_rsvps where event_id = $1 and user_id = $2", [id, user.id]);
    if (existing.length) {
      await query("delete from club_event_rsvps where event_id = $1 and user_id = $2", [id, user.id]);
      return json({ ok: true, going: false });
    }
    await query("insert into club_event_rsvps (event_id, user_id) values ($1,$2)", [id, user.id]);
    return json({ ok: true, going: true });
  } catch (error) {
    return handleError(error);
  }
}
