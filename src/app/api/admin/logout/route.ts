import { getAdmin, clearAdminSession, logAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function POST() {
  const admin = await getAdmin();
  if (admin) await logAdmin(admin.id, "admin.sign_out", "user", admin.id);
  await clearAdminSession();
  return Response.json({ ok: true });
}
