import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { PlannerClient } from "./PlannerClient";
import type { CampaignData } from "@/lib/campaign";

export const metadata = { title: "Marketing planner" };
export const dynamic = "force-dynamic";

export default async function PlannerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [books, campaigns] = await Promise.all([
    query<{ id: string; title: string; genre: string; price_kobo: number; is_free: boolean }>(
      "select id, title, genre, price_kobo, is_free from books where author_id = $1 order by updated_at desc limit 30",
      [user.id],
    ).catch(() => []),
    query<{ id: string; title: string; data: CampaignData; updated_at: string; book_id: string | null }>(
      "select id, title, data, updated_at, book_id from campaigns where user_id = $1 order by updated_at desc limit 20",
      [user.id],
    ).catch(() => []),
  ]);
  return (
    <PlannerClient
      authorName={user.pen_name || user.name}
      books={books.map((b) => ({ id: b.id, title: b.title, genre: b.genre, price: b.is_free ? "0" : String(b.price_kobo / 100) }))}
      saved={campaigns.map((c) => ({ ...c, data: typeof c.data === "string" ? (JSON.parse(c.data) as CampaignData) : c.data }))}
    />
  );
}
