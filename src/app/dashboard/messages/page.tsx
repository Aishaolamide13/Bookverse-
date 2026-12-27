import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { relativeTime } from "@/lib/money";
import { EmptyState, Avatar } from "@/components/Ui";
import { Icon } from "@/components/Icon";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const threads = await query<{
    id: string;
    subject: string;
    other_name: string;
    other_id: string;
    avatar_file_id: string | null;
    last: string | null;
    last_at: string;
    unread: number;
  }>(
    `select t.id, t.subject, coalesce(u.pen_name, u.name) as other_name, u.id as other_id, u.avatar_file_id,
       (select body from messages m where m.thread_id = t.id order by m.created_at desc limit 1) as last,
       t.last_message_at as last_at,
       (select count(*) from messages m where m.thread_id = t.id and m.sender_id <> $1 and m.read_at is null)::int as unread
     from message_threads t join users u on u.id = case when t.user_a = $1 then t.user_b else t.user_a end
     where t.user_a = $1 or t.user_b = $1
     order by t.last_message_at desc`,
    [user.id],
  );

  return (
    <>
      <div className="main-head">
        <div>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Conversations</div>
          <h1>Messages</h1>
          <p className="muted" style={{ marginTop: 6 }}>One thread per job or question. Everything stays on BookVerse.</p>
        </div>
        <Link href="/services" className="btn btn-sm"><Icon name="store" size={14} /> Find a professional</Link>
      </div>

      {threads.length === 0 ? (
        <EmptyState
          title="No conversations yet."
          body="Send a question from any service listing, or accept a proposal. Your threads will live here."
          action={<Link href="/services" className="btn btn-sm">Browse services</Link>}
          mood="idle"
        />
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          {threads.map((thread) => (
            <Link key={thread.id} href={`/dashboard/messages/${thread.id}`} className="list-row" style={{ padding: "16px 20px", margin: 0, background: thread.unread ? "#fffbf4" : undefined }}>
              <Avatar name={thread.other_name} size={42} src={thread.avatar_file_id ? `/api/files/${thread.avatar_file_id}` : null} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="spread" style={{ alignItems: "baseline" }}>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{thread.other_name}</span>
                  <span className="tiny muted">{relativeTime(thread.last_at)}</span>
                </div>
                <div className="tiny muted" style={{ marginBottom: 2 }}>{thread.subject}</div>
                <div className="small" style={{ color: thread.unread ? "var(--ink)" : "var(--muted)", fontWeight: thread.unread ? 600 : 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {thread.last}
                </div>
              </div>
              {thread.unread > 0 && <span className="tag" style={{ background: "#3b2a1e", color: "#fbf4e7", borderColor: "#3b2a1e" }}>{thread.unread}</span>}
              <Icon name="chevron" size={15} style={{ opacity: 0.4 }} />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
