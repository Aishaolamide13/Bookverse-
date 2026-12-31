import { query, newId } from "@/lib/db";
import { createSession, hashPassword, ROLES, slugify, type Role } from "@/lib/auth";
import { ApiError, cleanText, handleError, json, rateLimit, readJson, clientKey, assertSameOrigin } from "@/lib/http";
import { sendVerificationEmail } from "@/lib/verify";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await rateLimit(clientKey(req, "register"), 8, 3600);
    const body = await readJson<{ name?: string; email?: string; password?: string; roles?: string[]; role?: string }>(req);
    const name = cleanText(body.name, 80, "Full name");
    const email = cleanText(body.email, 160, "Email").toLowerCase();
    if (!EMAIL.test(email)) throw new ApiError("Enter a valid email address.");
    const password = typeof body.password === "string" ? body.password : "";
    if (password.length < 8) throw new ApiError("Your password must be at least 8 characters.");
    if (password.length > 200) throw new ApiError("That password is too long.");
    const requested = Array.isArray(body.roles) ? body.roles : body.role ? [body.role] : ["reader"];
    const roles = Array.from(new Set(requested.filter((r): r is Role => (ROLES as readonly string[]).includes(r))));
    if (!roles.length) roles.push("reader");
    const primary = (body.role && (ROLES as readonly string[]).includes(body.role) ? body.role : roles[0]) as Role;

    const existing = await query("select id from users where lower(email) = $1", [email]);
    if (existing.length) throw new ApiError("An account with that email already exists. Try signing in.");

    const base = slugify(name);
    const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const id = newId();
    const hash = await hashPassword(password);
    await query(
      `insert into users (id, email, password_hash, name, slug, roles, primary_role, bio, email_verified)
       values ($1,$2,$3,$4,$5,$6,$7,$8,false)`,
      [id, email, hash, name, slug, roles, primary, ""],
    );
    const verify = await sendVerificationEmail(id, email, name).catch(() => ({ sent: false, link: "", mailConfigured: false }));
    await createSession(id);
    return json(
      {
        ok: true,
        user: { id, name, slug, roles, primaryRole: primary },
        verificationSent: verify.sent,
        // When no email service is connected yet, the new account owner is shown the link on screen.
        verifyLink: verify.mailConfigured ? undefined : verify.link.replace(/^https?:\/\/[^/]+/, ""),
      },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
