import { guard, handleError, json, ApiError } from "@/lib/http";
import { storeFile } from "@/lib/uploads";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await guard(req, "studio-upload", 40, 3600);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new ApiError("Choose an image to upload.");
    const stored = await storeFile({ file, ownerId: user.id, kind: "studio" });
    if (!stored) throw new ApiError("The image could not be saved.");
    return json({ ok: true, url: `/api/files/${stored.id}`, name: stored.name }, 201);
  } catch (error) {
    return handleError(error);
  }
}
