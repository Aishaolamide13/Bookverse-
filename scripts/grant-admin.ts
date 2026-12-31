/**
 * Give or remove admin rights. Server-side only, run by an operator with database access:
 *   npx tsx scripts/grant-admin.ts someone@example.com          (grant)
 *   npx tsx scripts/grant-admin.ts someone@example.com --revoke (remove)
 * No API route can set users.is_admin.
 */
import { ensureSchema, query } from "../src/lib/db";

async function main() {
  const args = process.argv.slice(2);
  const email = (args.find((a) => !a.startsWith("--")) || "").trim().toLowerCase();
  const revoke = args.includes("--revoke");
  if (!email) {
    console.error("Usage: tsx scripts/grant-admin.ts <email> [--revoke]");
    process.exit(1);
  }
  await ensureSchema();
  const rows = await query<{ id: string; name: string; email: string }>(
    revoke
      ? "update users set is_admin = false where lower(email) = $1 returning id, name, email"
      : "update users set is_admin = true where lower(email) = $1 returning id, name, email",
    [email],
  );
  if (rows.length === 0) {
    console.error(`No account found for ${email}.`);
    process.exit(1);
  }
  if (revoke) {
    await query("delete from admin_sessions where user_id = $1", [rows[0].id]);
    await query("delete from admin_totp where user_id = $1", [rows[0].id]);
  }
  await query(
    "insert into admin_audit_log (id, admin_id, action, target_type, target_id, detail) values ($1, null, $2, 'user', $3, $4::jsonb)",
    [crypto.randomUUID(), revoke ? "admin.revoked_by_operator" : "admin.granted_by_operator", rows[0].id, JSON.stringify({ email })],
  );
  console.log(`${revoke ? "Admin removed from" : "Admin granted to"} ${rows[0].name} <${rows[0].email}>.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
