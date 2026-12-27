import { newId, query, type Queryable } from "./db";

export async function notify(
  q: Queryable["q"],
  input: { userId: string; kind?: string; title: string; body?: string; href?: string },
) {
  await q(
    "insert into notifications (id, user_id, kind, title, body, href) values ($1,$2,$3,$4,$5,$6)",
    [newId(), input.userId, input.kind ?? "info", input.title, input.body ?? "", input.href ?? ""],
  );
}

export async function unreadCount(userId: string): Promise<number> {
  const rows = await query<{ n: number }>(
    "select count(*)::int as n from notifications where user_id = $1 and read_at is null",
    [userId],
  );
  return rows[0]?.n ?? 0;
}
