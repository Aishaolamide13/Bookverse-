import { randomBytes } from "node:crypto";
import { newId, query } from "./db";
import { hashToken } from "./auth";
import { appUrl, mailConfigured, sendMail } from "./mail";

const VERIFY_HOURS = 48;

export async function createVerificationToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await query("delete from email_verifications where user_id = $1", [userId]);
  await query(
    "insert into email_verifications (id, user_id, token_hash, expires_at) values ($1, $2, $3, now() + ($4 || ' hours')::interval)",
    [newId(), userId, hashToken(token), String(VERIFY_HOURS)],
  );
  return token;
}

export async function sendVerificationEmail(userId: string, email: string, name: string): Promise<{ sent: boolean; link: string; mailConfigured: boolean }> {
  const token = await createVerificationToken(userId);
  const link = `${appUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  const result = await sendMail({
    to: email,
    subject: "Confirm your email for BookVerse",
    text: `Hello ${name},\n\nOpen this link to confirm your email address. The link works for ${VERIFY_HOURS} hours:\n\n${link}\n\nIf you did not create a BookVerse account, ignore this message.\n\n— BookVerse`,
    html: `<p>Hello ${escapeHtml(name)},</p><p>Open the link below to confirm your email address. The link works for ${VERIFY_HOURS} hours.</p><p><a href="${link}">Confirm my email</a></p><p>If you did not create a BookVerse account, ignore this message.</p><p>— BookVerse</p>`,
  });
  return { sent: result.sent, link, mailConfigured: mailConfigured() };
}

export async function confirmVerificationToken(token: string): Promise<{ ok: boolean; error?: string }> {
  if (!token || token.length < 20) return { ok: false, error: "This confirmation link is not valid." };
  const rows = await query<{ id: string; user_id: string; expires_at: string }>(
    "select id, user_id, expires_at from email_verifications where token_hash = $1 limit 1",
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return { ok: false, error: "This confirmation link has already been used or is not valid." };
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await query("delete from email_verifications where id = $1", [row.id]);
    return { ok: false, error: "This confirmation link has expired. Ask for a new one from your dashboard." };
  }
  await query("update users set email_verified = true where id = $1", [row.user_id]);
  await query("delete from email_verifications where user_id = $1", [row.user_id]);
  return { ok: true };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string);
}
