import { newId, query } from "./db";
import { ApiError } from "./http";

export const MAX_COVER_BYTES = 5 * 1024 * 1024;
export const MAX_MANUSCRIPT_BYTES = 25 * 1024 * 1024;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const DOC_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/msword": "doc",
  "application/epub+zip": "epub",
  "text/plain": "txt",
  "application/rtf": "rtf",
};

function magic(bytes: Uint8Array): string {
  const at = (i: number) => bytes[i] ?? 0;
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return "jpg";
  if (at(0) === 0x89 && at(1) === 0x50 && at(2) === 0x4e && at(3) === 0x47) return "png";
  if (at(0) === 0x52 && at(1) === 0x49 && at(2) === 0x46 && at(3) === 0x46 && at(8) === 0x57 && at(9) === 0x45) return "webp";
  if (at(0) === 0x47 && at(1) === 0x49 && at(2) === 0x46) return "gif";
  if (at(0) === 0x25 && at(1) === 0x50 && at(2) === 0x44 && at(3) === 0x46) return "pdf";
  if (at(0) === 0x50 && at(1) === 0x4b) return "zip";
  return "other";
}

function extension(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export async function storeFile(input: {
  file: File;
  ownerId: string;
  kind: "cover" | "manuscript" | "avatar" | "studio";
}): Promise<{ id: string; name: string; mime: string; size: number } | null> {
  const { file, ownerId, kind } = input;
  if (!file || typeof file === "string" || file.size === 0) return null;
  const max = kind === "manuscript" ? MAX_MANUSCRIPT_BYTES : MAX_COVER_BYTES;
  if (file.size > max) {
    throw new ApiError(
      `${kind === "manuscript" ? "Manuscript" : "Image"} is too large. Limit: ${Math.round((kind === "manuscript" ? MAX_MANUSCRIPT_BYTES : MAX_COVER_BYTES) / 1024 / 1024)} MB.`,
      413,
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sig = magic(bytes);
  const ext = extension(file.name);
  const mime = file.type || "application/octet-stream";

  if (kind === "cover" || kind === "avatar" || kind === "studio") {
    if (!IMAGE_TYPES.includes(mime) || !["jpg", "png", "webp", "gif"].includes(sig)) {
      throw new ApiError("The cover must be a JPG, PNG, WebP or GIF image.");
    }
  } else {
    const allowed = DOC_TYPES[mime] ?? (["pdf", "docx", "epub", "doc", "txt", "rtf"].includes(ext) ? ext : "");
    if (!allowed) throw new ApiError("The manuscript must be a PDF, DOCX, DOC, EPUB, RTF or TXT file.");
    if (sig === "zip" && !["docx", "epub"].includes(ext)) throw new ApiError("That ZIP file is not a DOCX or EPUB manuscript.");
    if (sig === "other" && !["txt", "rtf", "doc"].includes(ext)) throw new ApiError("That file does not look like a document.");
  }

  const id = newId();
  await query(
    "insert into files (id, owner_id, name, mime, size, kind, data) values ($1,$2,$3,$4,$5,$6,$7)",
    [id, ownerId, file.name.slice(0, 180), kind === "manuscript" ? file.type || "application/octet-stream" : mime, file.size, kind, Buffer.from(bytes)],
  );
  return { id, name: file.name, mime, size: file.size };
}
