import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getCurrentUser } from "@/lib/auth";
import { blobConfigured, MANUSCRIPT_CONTENT_TYPES, MAX_MANUSCRIPT_BYTES } from "@/lib/blob";
import { manuscriptPathAllowed } from "@/lib/uploads";
import { json } from "@/lib/http";

export const runtime = "nodejs";

/**
 * Gives the browser a short-lived token so a large manuscript uploads straight
 * to the private Blob store, without passing through a 4.5 MB function body.
 * The token only allows a manuscript under this user's own folder.
 */
export async function POST(req: Request) {
  if (!blobConfigured()) {
    return json({ ok: false, error: "Large uploads are not switched on. The owner must add BLOB_READ_WRITE_TOKEN." }, 503);
  }

  let body: HandleUploadBody;
  try {
    body = (await req.json()) as HandleUploadBody;
  } catch {
    return json({ ok: false, error: "Bad upload request." }, 400);
  }

  // Vercel calls back with no cookies, so a session check would drop the event.
  // handleUpload verifies that event with `x-vercel-signature` before we run it.
  const isCallback = body?.type === "blob.upload-completed";
  const user = await getCurrentUser();
  if (!user && !isCallback) return json({ ok: false, error: "Sign in to upload a manuscript." }, 401);

  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!user || !manuscriptPathAllowed(user.id, pathname)) {
          throw new Error("Uploads must be a PDF, DOCX, DOC, EPUB, RTF or TXT file in your own manuscript folder.");
        }
        return {
          allowedContentTypes: MANUSCRIPT_CONTENT_TYPES,
          maximumSizeInBytes: MAX_MANUSCRIPT_BYTES,
          access: "private",
          addRandomSuffix: false,
          tokenPayload: JSON.stringify({ userId: user.id }),
        };
      },
      onUploadCompleted: async () => {
        // The book form sends the pathname back, so nothing is needed here.
      },
    });
    return json(result);
  } catch (error) {
    return json({ ok: false, error: error instanceof Error ? error.message : "Upload failed." }, 400);
  }
}
