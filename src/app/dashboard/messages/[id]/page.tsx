import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { Avatar } from "@/components/Ui";
import { Icon } from "@/components/Icon";
import { MessageThread } from "./MessageThread";

export const metadata = { title: "Conversation" };
export const dynamic = "force-dynamic";

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const threads = await query<{
    id: string;
    subject: string;
    user_a: string;
    user_b: string;
    other_name: string;
    other_role: string;
    avatar_file_id: string | null;
    order_id: string | null;
    order_title: string | null;
  }>(
    `select t.id, t.subject, t.user_a, t.user_b, coalesce(u.pen_name, u.name) as other_name, u.primary_role as other_role,
       u.avatar_file_id, t.order_id, so.title as order_title
     from message_threads t
     join users u on u.id = case when t.user_a = $1 then t.user_b else t.user_a end
     left join service_orders so on so.id = t.order_id
     where t.id = $2 and (t.user_a = $1 or t.user_b = $1)`,
    [user.id, id],
  );
  const thread = threads[0];
  if (!thread) notFound();

  const rows = await query<{ id: string; sender_id: string; body: string; created_at: string; sender_name: string }>(
    `select m.id, m.sender_id, m.body, m.created_at, coalesce(u.pen_name, u.name) as sender_name
     from messages m join users u on u.id = m.sender_id where m.thread_id = $1 order by m.created_at asc limit 200`,
    [id],
  );

  await query("update messages set read_at = now() where thread_id = $1 and sender_id <> $2 and read_at is null", [id, user.id]);

  const messages = rows.map((message) => ({ ...message, is_mine: message.sender_id === user.id }));

  return (
    <>
      <div className="main-head" style={{ marginBottom: 16 }}>
        <div className="row" style={{ gap: 12 }}>
          <Link href="/dashboard/messages" className="icon-btn" aria-label="Back to messages"><Icon name="arrow" size={16} style={{ transform: "rotate(180deg)" }} /></Link>
          <Avatar name={thread.other_name} size={42} src={thread.avatar_file_id ? `/api/files/${thread.avatar_file_id}` : null} />
          <div>
            <h1 style={{ fontSize: 27 }}>{thread.other_name}</h1>
            <div className="tiny muted" style={{ textTransform: "capitalize" }}>{thread.other_role} · {thread.subject}</div>
          </div>
        </div>
        {thread.order_id && (
          <div className="tag"><Icon name="store" size={12} /> Order: {thread.order_title ?? "Service order"}</div>
        )}
      </div>

      <div className="card card-pad">
        <MessageThread threadId={thread.id} initialMessages={messages} meId={user.id} canSend />
      </div>
      <p className="tiny muted" style={{ marginTop: 12 }}>
        Keep payment and files on BookVerse. Never share card details in a message.
      </p>
    </>
  );
}
