import { requireAdminApi, logAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { ApiError, handleError, json } from "@/lib/http";
import { isMimoState } from "@/lib/mimoShared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Remove an uploaded asset so the state falls back to the built-in image. */
export async function DELETE(req: Request, { params }: { params: Promise<{ state: string }> }) {
  try {
    const auth = await requireAdminApi();
    if ("response" in auth) return auth.response;
    const { state } = await params;
    const kind = new URL(req.url).searchParams.get("kind");
    if (!isMimoState(state)) throw new ApiError("Unknown animation state.");
    if (kind !== "image" && kind !== "video") throw new ApiError("Choose image or video.");
    const column = kind === "video" ? "video_file_id" : "image_file_id";
    await query(
      `insert into mimo_assets (state, ${column}, updated_by, updated_at)
       values ($1, null, $2, now())
       on conflict (state) do update set ${column} = null, updated_by = excluded.updated_by, updated_at = now()`,
      [state, auth.admin.id],
    );
    await logAdmin(auth.admin.id, kind === "video" ? "mimo.video.remove" : "mimo.image.remove", "mimo", state);
    return json({ ok: true, state, kind });
  } catch (error) {
    return handleError(error);
  }
}
