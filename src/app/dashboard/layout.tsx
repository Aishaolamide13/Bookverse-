import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { RailNav, MobileTopBar, MobileDock } from "@/components/DashboardNav";
import { VerifyEmailBanner } from "@/components/VerifyEmailBanner";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");

  let unread = 0;
  let messages = 0;
  try {
    const [notif, msg] = await Promise.all([
      query<{ n: number }>("select count(*)::int as n from notifications where user_id = $1 and read_at is null", [user.id]),
      query<{ n: number }>(
        `select count(*)::int as n from messages m join message_threads t on t.id = m.thread_id
         where m.sender_id <> $1 and m.read_at is null and (t.user_a = $1 or t.user_b = $1)`,
        [user.id],
      ),
    ]);
    unread = notif[0]?.n ?? 0;
    messages = msg[0]?.n ?? 0;
  } catch {
    // Notifications are non-critical for rendering the shell.
  }

  return (
    <div className="shell">
      <RailNav user={user} unread={unread} messages={messages} />
      <div className="main-wrap" style={{ minWidth: 0 }}>
        <MobileTopBar name={user.name} unread={unread} avatar={user.avatar_file_id} />
        <main className="main" id="main">
          {user.email_verified === false && <VerifyEmailBanner email={user.email} />}
          {children}
        </main>
      </div>
      <MobileDock roles={user.roles ?? [user.primary_role]} primaryRole={user.primary_role} />
    </div>
  );
}
