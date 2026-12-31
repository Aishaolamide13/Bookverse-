import Link from "next/link";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getAdmin, getAdminPending, generateTotpSecret, otpauthUri } from "@/lib/admin";
import { AdminCodeForm } from "../AdminForms";
import "../../admin.css";

export const metadata = { title: "Admin two-step setup" };
export const dynamic = "force-dynamic";

export default async function AdminSetupPage() {
  if (await getAdmin()) redirect("/admin");
  const pending = await getAdminPending();
  if (!pending) redirect("/admin/login");
  if (pending.purpose !== "setup") redirect("/admin/verify");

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
  const users = await query<{ email: string }>("select email from users where id = $1", [pending.user_id]);
  const email = users[0]?.email || "admin@bookverse.app";

  return (
    <div className="adm">
      <div className="adm-gate">
        <div className="adm-gate-card">
          <span className="adm-k">Step 2 of 2 · first time</span>
          <h1>Add two-step sign-in.</h1>
          <p>
            In your authenticator app (Google Authenticator, Authy, 1Password and others), add an account and choose the key option.
            Account name: <b>BookVerse Admin</b>. Email: <b>{email}</b>. Or paste the setup link below.
          </p>
          <label>Secret key</label>
          <div className="adm-secret" aria-label="Two-step secret key">{secret}</div>
          <label>Setup link</label>
          <div className="adm-secret" aria-label="Two-step setup link">{otpauthUri(secret, email)}</div>
          <AdminCodeForm mode="setup" />
          <div className="adm-gate-links">
            <Link href="/admin/login">Start again</Link>
            <span>Keep this key private.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
