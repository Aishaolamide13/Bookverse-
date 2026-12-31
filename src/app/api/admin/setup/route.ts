import { query, newId } from "@/lib/db";
import {
  getAdminPending,
  clearAdminPending,
  generateTotpSecret,
  verifyTotp,
  createAdminSession,
  logAdmin,
} from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Step 2a (first time): confirm the authenticator code and open the admin session. */
export async function POST(request: Request) {
  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const pending = await getAdminPending();
  if (!pending || pending.purpose !== "setup") {
    return Response.json({ error: "Your sign-in step has expired. Start again." }, { status: 401 });
  }
  const rows = await query<{ secret: string; confirmed_at: string | null }>(
    "select secret, confirmed_at from admin_totp where user_id = $1 limit 1",
    [pending.user_id],
  );
  let secret = rows[0]?.secret;
  if (!secret) {
    secret = generateTotpSecret();
    await query("insert into admin_totp (user_id, secret) values ($1, $2) on conflict (user_id) do update set secret = excluded.secret, confirmed_at = null", [
      pending.user_id,
      secret,
    ]);
  }
  if (rows[0]?.confirmed_at) {
    return Response.json({ error: "Two-step sign-in is already set up. Start sign-in again." }, { status: 409 });
  }
  if (!verifyTotp(secret, String(body.code || ""))) {
    return Response.json({ error: "That code did not match. Check the time on your phone and try the newest code." }, { status: 400 });
  }
  await query("update admin_totp set confirmed_at = now() where user_id = $1", [pending.user_id]);
  await clearAdminPending();
  await createAdminSession(pending.user_id);
  await logAdmin(pending.user_id, "admin.two_step_enabled", "user", pending.user_id);
  await logAdmin(pending.user_id, "admin.sign_in", "user", pending.user_id, { setup: true });
  void newId;
  return Response.json({ ok: true, next: "/admin" });
}
