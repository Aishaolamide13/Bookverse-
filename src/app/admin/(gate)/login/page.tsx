import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin";
import { AdminLoginForm } from "../AdminForms";
import "../../admin.css";

export const metadata = { title: "Admin sign in" };
export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="adm">
      <div className="adm-gate">
        <div className="adm-gate-card">
          <span className="adm-k">BookVerse admin</span>
          <h1>The night desk.</h1>
          <p>For BookVerse staff only. Sign in with your account, then with the 6-digit code from your authenticator app.</p>
          <AdminLoginForm />
          <div className="adm-gate-links">
            <Link href="/">Back to BookVerse</Link>
            <span>Every sign-in is logged.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
