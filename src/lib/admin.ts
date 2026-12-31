import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { query, newId } from "./db";
import { hashToken } from "./auth";

/**
 * Stage 2 admin access.
 * Three locks:
 *  1. users.is_admin is set on the server only (SQL / scripts/grant-admin.ts). No API can set it.
 *  2. Sign-in needs the account password and a 6-digit code from an authenticator app (TOTP).
 *  3. Every admin page and every admin API calls requireAdmin / requireAdminApi.
 * Admin sessions live in their own cookie and table, separate from normal user sessions.
 */

export const ADMIN_COOKIE = "bv_admin";
export const ADMIN_PENDING_COOKIE = "bv_admin_pending";
const ADMIN_SESSION_HOURS = 8;
const PENDING_MINUTES = 10;

export type AdminUser = {
  id: string;
  email: string;
  name: string;
  roles: string[];
  primary_role: string;
};

/* ── TOTP (RFC 6238, SHA-1, 6 digits, 30 seconds) ─────────────────── */

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(input: string): Buffer {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

function hotp(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const msg = Buffer.alloc(8);
  msg.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  msg.writeUInt32BE(counter >>> 0, 4);
  const digest = createHmac("sha1", key).update(msg).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const code =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

export function verifyTotp(secret: string, code: string): boolean {
  const clean = (code || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean) || !secret) return false;
  const step = Math.floor(Date.now() / 30_000);
  for (let drift = -1; drift <= 1; drift++) {
    const expected = Buffer.from(hotp(secret, step + drift));
    const given = Buffer.from(clean);
    if (expected.length === given.length && timingSafeEqual(expected, given)) return true;
  }
  return false;
}

export function otpauthUri(secret: string, email: string): string {
  const issuer = "BookVerse Admin";
  const label = encodeURIComponent(`${issuer}:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

/* ── cookies & sessions ─────────────────────────────────────────────── */

const sessionExpiry = () => new Date(Date.now() + ADMIN_SESSION_HOURS * 60 * 60 * 1000);

export async function createAdminSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = sessionExpiry();
  await query("delete from admin_sessions where expires_at < now()");
  await query("insert into admin_sessions (id, user_id, token_hash, expires_at) values ($1, $2, $3, $4)", [
    newId(),
    userId,
    hashToken(token),
    expires.toISOString(),
  ]);
  const jar = await cookies();
  jar.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearAdminSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token) await query("delete from admin_sessions where token_hash = $1", [hashToken(token)]).catch(() => {});
  jar.delete({ name: ADMIN_COOKIE, path: "/" });
}

/** The signed-in admin, or null. Always reads the database. */
export const getAdmin = cache(async (): Promise<AdminUser | null> => {
  try {
    const jar = await cookies();
    const token = jar.get(ADMIN_COOKIE)?.value;
    if (!token) return null;
    const rows = await query<AdminUser>(
      `select u.id, u.email, u.name, u.roles, u.primary_role
       from admin_sessions s join users u on u.id = s.user_id
       where s.token_hash = $1 and s.expires_at > now() and u.is_admin = true limit 1`,
      [hashToken(token)],
    );
    return rows[0] ?? null;
  } catch {
    return null;
  }
});

/** For server pages: redirect to the admin sign-in when not allowed. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** For API routes: returns the admin, or a ready 401/403 response. */
export async function requireAdminApi(): Promise<{ admin: AdminUser } | { response: Response }> {
  const admin = await getAdmin();
  if (!admin) return { response: Response.json({ error: "Admin sign-in required." }, { status: 401 }) };
  return { admin };
}

/* ── pending step (between password and code) ───────────────────────── */

export async function createAdminPending(userId: string, purpose: "setup" | "verify"): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + PENDING_MINUTES * 60 * 1000);
  await query("delete from admin_pending where expires_at < now()");
  await query("insert into admin_pending (id, user_id, token_hash, purpose, expires_at) values ($1, $2, $3, $4, $5)", [
    newId(),
    userId,
    hashToken(token),
    purpose,
    expires.toISOString(),
  ]);
  const jar = await cookies();
  jar.set(ADMIN_PENDING_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export type AdminPending = { id: string; user_id: string; purpose: "setup" | "verify" };

export async function getAdminPending(): Promise<AdminPending | null> {
  try {
    const jar = await cookies();
    const token = jar.get(ADMIN_PENDING_COOKIE)?.value;
    if (!token) return null;
    const rows = await query<AdminPending>(
      `select p.id, p.user_id, p.purpose
       from admin_pending p join users u on u.id = p.user_id
       where p.token_hash = $1 and p.expires_at > now() and u.is_admin = true limit 1`,
      [hashToken(token)],
    );
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

export async function clearAdminPending(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(ADMIN_PENDING_COOKIE)?.value;
  if (token) {
    await query("delete from admin_pending where token_hash = $1", [hashToken(token)]).catch(() => {});
  }
  jar.delete({ name: ADMIN_PENDING_COOKIE, path: "/" });
}

/* ── audit log ──────────────────────────────────────────────────────── */

export async function logAdmin(
  adminId: string | null,
  action: string,
  targetType = "",
  targetId = "",
  detail: Record<string, unknown> = {},
): Promise<void> {
  await query(
    "insert into admin_audit_log (id, admin_id, action, target_type, target_id, detail) values ($1, $2, $3, $4, $5, $6::jsonb)",
    [newId(), adminId, action, targetType, String(targetId || ""), JSON.stringify(detail)],
  ).catch(() => {});
}

/* ── simple login throttle (per server instance) ────────────────────── */

const attempts = new Map<string, { count: number; until: number }>();

export function loginLocked(email: string): boolean {
  const entry = attempts.get(email.toLowerCase());
  if (!entry) return false;
  if (entry.until > Date.now()) return true;
  attempts.delete(email.toLowerCase());
  return false;
}

export function recordLoginFailure(email: string): void {
  const key = email.toLowerCase();
  const entry = attempts.get(key) ?? { count: 0, until: 0 };
  entry.count += 1;
  if (entry.count >= 5) {
    entry.until = Date.now() + 10 * 60 * 1000;
    entry.count = 0;
  }
  attempts.set(key, entry);
}

export function clearLoginFailures(email: string): void {
  attempts.delete(email.toLowerCase());
}
