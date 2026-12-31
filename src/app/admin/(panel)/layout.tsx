import { requireAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/AdminNav";
import "../admin.css";

export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="adm">
      <div className="adm-shell">
        <AdminNav name={admin.name} email={admin.email} />
        <main className="adm-main">{children}</main>
      </div>
    </div>
  );
}
