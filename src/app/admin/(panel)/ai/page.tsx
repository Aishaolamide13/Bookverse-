import { requireAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { humanDate } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · AI usage" };

export default async function AdminAiPage() {
  await requireAdmin();
  const [byUser, recent, totals] = await Promise.all([
    query<{ user_name: string; conversations: number; messages: number; last_at: string | null }>(
      `select coalesce(u.pen_name, u.name) as user_name,
         count(distinct c.id)::int as conversations,
         count(m.id)::int as messages,
         max(coalesce(m.created_at, c.updated_at)) as last_at
       from ai_conversations c
       join users u on u.id = c.user_id
       left join ai_messages m on m.conversation_id = c.id
       group by u.id, u.pen_name, u.name
       order by messages desc limit 40`,
    ).catch(() => []),
    query<{ id: string; title: string; user_name: string; updated_at: string; messages: number }>(
      `select c.id, c.title, c.updated_at, coalesce(u.pen_name, u.name) as user_name,
         (select count(*)::int from ai_messages m where m.conversation_id = c.id) as messages
       from ai_conversations c join users u on u.id = c.user_id
       order by c.updated_at desc limit 25`,
    ).catch(() => []),
    query<{ conversations: number; messages: number; today: number }>(
      `select (select count(*)::int from ai_conversations) as conversations,
         (select count(*)::int from ai_messages) as messages,
         (select count(*)::int from ai_messages where created_at >= date_trunc('day', now())) as today`,
    ).catch(() => [{ conversations: 0, messages: 0, today: 0 }]),
  ]);
  const t = totals[0];

  return (
    <>
      <div className="adm-head">
        <div>
          <span className="adm-k">System</span>
          <h1>AI usage</h1>
          <p>How the Mimo writing assistant is used: chat counts by person, newest chats first. Message text stays private to the writer; admins see counts and titles only.</p>
        </div>
      </div>

      <div className="adm-grid">
        <div className="adm-stat"><span>Conversations</span><b>{t.conversations}</b><small>All time</small></div>
        <div className="adm-stat"><span>Messages</span><b>{t.messages}</b><small>User and assistant turns</small></div>
        <div className="adm-stat"><span>Today</span><b>{t.today}</b><small>Messages since midnight</small></div>
        <div className="adm-stat"><span>Active writers</span><b>{byUser.length}</b><small>People with at least one chat</small></div>
      </div>

      <div className="adm-card">
        <h2>By person</h2>
        <div className="adm-table-wrap" style={{ marginTop: 4 }}>
          <table>
            <thead><tr><th>Person</th><th>Chats</th><th>Messages</th><th>Last used</th></tr></thead>
            <tbody>
              {byUser.length === 0 && <tr><td colSpan={4} className="adm-empty">No AI chats yet.</td></tr>}
              {byUser.map((u, i) => (
                <tr key={i}>
                  <td><b>{u.user_name}</b></td>
                  <td>{u.conversations}</td>
                  <td>{u.messages}</td>
                  <td className="adm-muted">{u.last_at ? humanDate(u.last_at) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-card">
        <h2>Newest chats</h2>
        <div className="adm-table-wrap" style={{ marginTop: 4 }}>
          <table>
            <thead><tr><th>Chat title</th><th>Person</th><th>Messages</th><th>Updated</th></tr></thead>
            <tbody>
              {recent.length === 0 && <tr><td colSpan={4} className="adm-empty">No AI chats yet.</td></tr>}
              {recent.map((c) => (
                <tr key={c.id}>
                  <td><b>{c.title}</b></td>
                  <td>{c.user_name}</td>
                  <td>{c.messages}</td>
                  <td className="adm-muted">{humanDate(c.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
