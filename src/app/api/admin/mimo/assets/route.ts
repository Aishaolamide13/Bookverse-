import { requireAdminApi, logAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { ApiError, handleError, json } from "@/lib/http";
import { storeFile } from "@/lib/uploads";
import { isMimoState } from "@/lib/mimoShared";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Upload or replace one Mimo asset: an image (PNG/JPG/WebP) or a video (MP4/WebM). */
export async function POST(req: Request) {
  try {
    const auth = await requireAdminApi();
    if ("response" in auth) return auth.response;

    const form = await req.formData();
    const state = String(form.get("state") || "");
    const kind = String(form.get("kind") || "");
    const file = form.get("file");
    if (!isMimoState(state)) throw new ApiError("Unknown animation state.");
    if (kind !== "image" && kind !== "video") throw new ApiError("Choose image or video.");
    if (!(file instanceof File) || file.size === 0) throw new ApiError(kind === "video" ? "Choose a video to upload." : "Choose an image to upload.");

    const stored = await storeFile({ file, ownerId: auth.admin.id, kind: "mimo" });
    if (!stored) throw new ApiError("The file could not be saved.");

    const isVideo = stored.mime === "video/mp4" || stored.mime === "video/webm";
    if (kind === "video" && !isVideo) throw new ApiError("The animation must be an MP4 or WebM video.");
    if (kind === "image" && isVideo) throw new ApiError("The image must be a PNG, JPG or WebP file.");

    const column = kind === "video" ? "video_file_id" : "image_file_id";
    await query(
      `insert into mimo_assets (state, ${column}, updated_by, updated_at)
       values ($1, $2, $3, now())
       on conflict (state) do update set ${column} = excluded.${column}, updated_by = excluded.updated_by, updated_at = now()`,
      [state, stored.id, auth.admin.id],
    );
    await logAdmin(auth.admin.id, kind === "video" ? "mimo.video.upload" : "mimo.image.upload", "mimo", state, {
      fileId: stored.id,
      mime: stored.mime,
      size: stored.size,
    });
    return json({ ok: true, state, kind, url: `/api/files/${stored.id}`, mime: stored.mime, name: stored.name }, 201);
  } catch (error) {
    return handleError(error);
  }
}
