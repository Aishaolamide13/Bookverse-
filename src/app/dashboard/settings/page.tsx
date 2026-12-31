import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppearanceSettings } from "@/components/AppearanceSettings";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Appearance" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/settings");
  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Make it yours</div>
          <h1>Appearance</h1>
          <p className="muted" style={{ marginTop: 6 }}>Change the colours and fonts of BookVerse. Your books, dashboard and reader follow your choice.</p>
        </div>
        <Link href="/dashboard/profile" className="btn btn-ghost btn-sm">
          <Icon name="settings" size={14} /> Profile &amp; roles
        </Link>
      </div>
      <AppearanceSettings />
    </>
  );
}
