import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import type { DesignData } from "@/lib/studio";
import { StudioEditor } from "./StudioEditor";

export const metadata = { title: "Studio editor" };
export const dynamic = "force-dynamic";

export default async function DesignEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const rows = await query<{ id: string; title: string; template: string; data: DesignData; user_id: string }>(
    "select id, title, template, data, user_id from designs where id = $1",
    [id],
  );
  const design = rows[0];
  if (!design || design.user_id !== user.id) notFound();
  let data = design.data;
  if (typeof data === "string") data = JSON.parse(data) as DesignData;
  return <StudioEditor id={design.id} initialTitle={design.title} initialData={data} template={design.template} />;
}
