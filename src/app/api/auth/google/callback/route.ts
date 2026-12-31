import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { newId, query } from "@/lib/db";
import { createSession, hashPassword, slugify } from "@/lib/auth";
import { appUrl, googleConfigured } from "@/lib/google";
import { randomBytes } from "node:crypto";

export async function GET(req: Request) {
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?google=${reason}`, appUrl()));
  try {
    if (!googleConfigured()) return fail("unconfigured");
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const jar = await cookies();
    const expected = jar.get("bv_oauth_state")?.value;
    jar.delete("bv_oauth_state");
    if (!code || !state || !expected || state !== expected) return fail("state");

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: `${appUrl()}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail("token");
    const tokens = (await tokenRes.json()) as { id_token?: string; access_token?: string };
    let profile: { sub?: string; email?: string; email_verified?: boolean; name?: string } | null = null;
    if (tokens.id_token) {
      const payload = tokens.id_token.split(".")[1];
      if (payload) profile = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    }
    if (!profile && tokens.access_token) {
      const info = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (info.ok) profile = await info.json();
    }
    const email = profile?.email?.toLowerCase();
    if (!profile?.sub || !email) return fail("email");
    if (profile.email_verified === false) return fail("unverified");

    let rows = await query<{ id: string }>("select id from users where google_id = $1 or lower(email) = $2 limit 1", [profile.sub, email]);
    let userId = rows[0]?.id;
    if (!userId) {
      userId = newId();
      const name = profile.name?.trim().slice(0, 80) || email.split("@")[0];
      const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;
      const randomPassword = randomBytes(32).toString("hex");
      await query(
        `insert into users (id, email, password_hash, name, slug, roles, primary_role, bio, email_verified, google_id)
         values ($1,$2,$3,$4,$5,array['reader'],'reader','',true,$6)`,
        [userId, email, await hashPassword(randomPassword), name, slug, profile.sub],
      );
    } else {
      await query("update users set google_id = coalesce(google_id, $2), email_verified = true where id = $1", [userId, profile.sub]);
    }
    await createSession(userId);
    return NextResponse.redirect(new URL("/dashboard", appUrl()));
  } catch (error) {
    console.error("[google]", error);
    return fail("failed");
  }
}
