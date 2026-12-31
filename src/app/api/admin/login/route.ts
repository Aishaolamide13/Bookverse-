import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import {
  createAdminPending,
  clearAdminPending,
  loginLocked,
  recordLoginFailure,
  clearLoginFailures,
  getAdminPending,
} from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Step 1 of admin sign-in: password. Never says whether an email exists. */
export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password) return Response.json({ error: "Enter your email and password." }, { status: 400 });
  if (loginLocked(email)) {
    return Response.json({ error: "Too many tries. Wait 10 minutes, then try again." }, { status: 429 });
  }

  const rows = await query<{ id: string; password_hash: string; is_admin: boolean }>(
    "select id, password_hash, is_admin from users where lower(email) = $1 limit 1",
    [email],
  ).catch(() => []);
  const user = rows[0];
  const ok = user ? await verifyPassword(password, user.password_hash) : false;
  if (!user || !ok || !user.is_admin) {
    recordLoginFailure(email);
    return Response.json({ error: "Email or password is not correct." }, { status: 401 });
  }
  clearLoginFailures(email);

  // A new password step replaces any older pending step in this browser.
  await clearAdminPending().catch(() => {});
  const existing = await getAdminPending();
  void existing;
  const totp = await query<{ confirmed_at: string | null }>(
    "select confirmed_at from admin_totp where user_id = $1 limit 1",
    [user.id],
  ).catch(() => []);
  const purpose: "setup" | "verify" = totp[0]?.confirmed_at ? "verify" : "setup";
  await createAdminPending(user.id, purpose);
  return Response.json({ ok: true, next: purpose === "setup" ? "/admin/setup" : "/admin/verify" });
}
