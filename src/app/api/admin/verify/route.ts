import { query } from "@/lib/db";
import { getAdminPending, clearAdminPending, verifyTotp, createAdminSession, logAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Step 2b: check the 6-digit code from the authenticator app. */
export async function POST(request: Request) {
  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const pending = await getAdminPending();
  if (!pending || pending.purpose !== "verify") {
    return Response.json({ error: "Your sign-in step has expired. Start again." }, { status: 401 });
  }
  const rows = await query<{ secret: string; confirmed_at: string | null }>(
    "select secret, confirmed_at from admin_totp where user_id = $1 limit 1",
    [pending.user_id],
  );
  const totp = rows[0];
  if (!totp || !totp.confirmed_at || !verifyTotp(totp.secret, String(body.code || ""))) {
    return Response.json({ error: "That code did not match. Use the newest code from your authenticator app." }, { status: 400 });
  }
  await clearAdminPending();
  await createAdminSession(pending.user_id);
  await logAdmin(pending.user_id, "admin.sign_in", "user", pending.user_id);
  return Response.json({ ok: true, next: "/admin" });
}
