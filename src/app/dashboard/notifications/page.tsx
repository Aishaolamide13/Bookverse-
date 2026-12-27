import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { relativeTime } from "@/lib/money";
import { Icon } from "@/components/Icon";
import { EmptyState } from "@/components/Ui";
import { MarkAllRead } from "./MarkAllRead";

export const metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query<{ id: string; title: string; body: string; href: string; kind: string; read_at: string | null; created_at: string }>(
    "select id, title, body, href, kind, read_at, created_at from notifications where user_id = $1 order by created_at desc limit 60",
    [user.id],
  );
  const unread = rows.filter((r) => !r.read_at).length;

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Inbox</div>
          <h1>Notifications</h1>
          <p className="muted" style={{ marginTop: 6 }}>{unread} unread · we only tell you about real activity.</p>
        </div>
        {unread > 0 && <MarkAllRead />}
      </div>
      {rows.length === 0 ? (
        <EmptyState title="All quiet." body="Sales, proposals, reviews and messages will appear here. No noise." mood="sleep" />
      ) : (
        <div className="card card-pad">
          {rows.map((n) => (
            <Link key={n.id} href={n.href || "/dashboard/notifications"} className="list-row" style={{ alignItems: "flex-start" }}>
              <div className="ledger-icon" style={{ background: n.read_at ? "#f3e8d8" : "#eadbc5" }}>
                <Icon name={n.kind === "sale" ? "wallet" : n.kind === "message" ? "mail" : n.kind === "review" ? "star" : n.kind === "proposal" ? "pen" : "bell"} size={16} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="row" style={{ gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{n.title}</span>
                  {!n.read_at && <span style={{ width: 6, height: 6, borderRadius: 9, background: "var(--clay)" }} />}
                </div>
                <div className="small muted">{n.body}</div>
                <div className="tiny muted" style={{ marginTop: 3 }}>{relativeTime(n.created_at)}</div>
              </div>
              <Icon name="chevron" size={15} style={{ opacity: 0.4 }} />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
