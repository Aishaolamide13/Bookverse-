import { query } from "@/lib/db";
import { requireAdminApi, logAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Close or dismiss a reader report. Nothing is deleted; the change is logged. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireAdminApi();
  if ("response" in gate) return gate.response;
  const { id } = await params;
  let body: { status?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request." }, { status: 400 });
  }
  const status = body.status;
  if (status !== "resolved" && status !== "dismissed" && status !== "open") {
    return Response.json({ error: "Unknown status." }, { status: 400 });
  }
  const rows = await query<{ id: string; target_type: string; target_id: string; status: string }>(
    "select id, target_type, target_id, status from reports where id = $1 limit 1",
    [id],
  );
  const report = rows[0];
  if (!report) return Response.json({ error: "Report not found." }, { status: 404 });
  if (status === "open") {
    await query("update reports set status = 'open', resolved_by = null, resolved_at = null where id = $1", [id]);
  } else {
    await query("update reports set status = $2, resolved_by = $3, resolved_at = now() where id = $1", [id, status, gate.admin.id]);
  }
  await logAdmin(gate.admin.id, "report." + status, "report", id, {
    targetType: report.target_type,
    targetId: report.target_id,
    from: report.status,
  });
  return Response.json({ ok: true });
}
