import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, getAdminPending, clearAdminSession } from "@/lib/admin";
import { AdminCodeForm } from "../AdminForms";
import "../../admin.css";

export const metadata = { title: "Admin code" };
export const dynamic = "force-dynamic";

export default async function AdminVerifyPage() {
  if (await getAdmin()) redirect("/admin");
  const pending = await getAdminPending();
  if (!pending) redirect("/admin/login");
  if (pending.purpose === "setup") redirect("/admin/setup");
  return (
    <div className="adm">
      <div className="adm-gate">
        <div className="adm-gate-card">
          <span className="adm-k">Step 2 of 2</span>
          <h1>Enter your code.</h1>
          <p>Open your authenticator app and type the current 6-digit BookVerse Admin code. It changes every 30 seconds.</p>
          <AdminCodeForm mode="verify" />
          <div className="adm-gate-links">
            <Link href="/admin/login">Start again</Link>
            <span>This step ends in 10 minutes.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
