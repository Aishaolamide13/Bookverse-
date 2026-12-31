import { guard, handleError, json, rateLimit } from "@/lib/http";
import { query } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/verify";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "verify-send", 5, 3600);
    if (user.email_verified) return json({ ok: true, alreadyVerified: true });
    const full = await query<{ email: string; name: string }>("select email, name from users where id = $1", [user.id]);
    if (!full[0]) return json({ ok: false, error: "Account not found." }, 404);
    await rateLimit(`verify-send-ip:${user.id}`, 5, 3600);
    const result = await sendVerificationEmail(user.id, full[0].email, full[0].name);
    return json({
      ok: true,
      sent: result.sent,
      mailConfigured: result.mailConfigured,
      link: result.mailConfigured ? undefined : result.link.replace(/^https?:\/\/[^/]+/, ""),
      message: result.sent
        ? `We sent a confirmation link to ${full[0].email}.`
        : "Email delivery is not connected yet. Use the confirmation link shown below.",
    });
  } catch (error) {
    return handleError(error);
  }
}
