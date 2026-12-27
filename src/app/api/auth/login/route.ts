import { query } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { ApiError, assertSameOrigin, cleanText, clientKey, handleError, json, rateLimit, readJson } from "@/lib/http";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await rateLimit(clientKey(req, "login"), 12, 600);
    const body = await readJson<{ email?: string; password?: string }>(req);
    const email = cleanText(body.email, 160, "Email").toLowerCase();
    const password = typeof body.password === "string" ? body.password : "";
    if (!password) throw new ApiError("Enter your password.");

    const rows = await query<{ id: string; password_hash: string; name: string }>(
      "select id, password_hash, name from users where lower(email) = $1",
      [email],
    );
    const user = rows[0];
    const valid = user ? await verifyPassword(password, user.password_hash) : false;
    if (!user || !valid) throw new ApiError("Email or password is not correct.", 401);
    await createSession(user.id);
    return json({ ok: true, name: user.name });
  } catch (error) {
    return handleError(error);
  }
}
