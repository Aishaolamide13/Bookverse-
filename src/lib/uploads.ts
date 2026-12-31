import { newId, query } from "./db";
import { ApiError } from "./http";

export const MAX_COVER_BYTES = 5 * 1024 * 1024;
export const MAX_MANUSCRIPT_BYTES = 25 * 1024 * 1024;
/** Short looping mascot clips stay small so they load quickly on phones. */
export const MAX_MIMO_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_MIMO_VIDEO_BYTES = 4 * 1024 * 1024;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const IMAGE_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};
const DOC_MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
  epub: "application/epub+zip",
  txt: "text/plain",
  rtf: "application/rtf",
};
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
  if (at(0) === 0x1a && at(1) === 0x45 && at(2) === 0xdf && at(3) === 0xa3) return "webm";
  if (at(4) === 0x66 && at(5) === 0x74 && at(6) === 0x79 && at(7) === 0x70) return "mp4";
  return "other";
}

function extension(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

/**
 * True only for a manuscript path directly inside this owner's folder.
 * One path segment, no `..`, and an allowed document extension: a token for
 * `manuscripts/<me>/../<someone-else>/x.pdf` must never be issued.
 */
export function manuscriptPathAllowed(ownerId: string, pathname: string): boolean {
  const prefix = `manuscripts/${ownerId}/`;
  const path = (pathname || "").trim();
  if (!ownerId || !path.startsWith(prefix)) return false;
  const rest = path.slice(prefix.length);
  if (!rest || rest.includes("/") || rest.includes("..")) return false;
  return Boolean(DOC_MIME[extension(rest)]);
}

/**
 * Record a manuscript that the browser already uploaded to private Blob.
 * The pathname must sit under this owner's folder, so one author cannot claim
 * another author's file.
 */
export async function storeBlobFile(input: {
  ownerId: string;
  pathname: string;
  name: string;
  size: number;
}): Promise<{ id: string; name: string; mime: string; size: number }> {
  const pathname = input.pathname.trim();
  if (!manuscriptPathAllowed(input.ownerId, pathname)) {
    throw new ApiError("That upload does not belong to your account.", 403);
  }
  const ext = extension(input.name || pathname);
  const mime = DOC_MIME[ext];
  if (!mime) throw new ApiError("The manuscript must be a PDF, DOCX, DOC, EPUB, RTF or TXT file.");
  const size = Math.max(0, Math.round(Number(input.size) || 0));
  if (size === 0) throw new ApiError("The uploaded manuscript is empty.");
  if (size > MAX_MANUSCRIPT_BYTES) throw new ApiError("The manuscript is too large. Limit: 25 MB.", 413);

  const id = newId();
  await query(
    "insert into files (id, owner_id, name, mime, size, kind, pathname, storage) values ($1,$2,$3,$4,$5,'manuscript',$6,'blob')",
    [id, input.ownerId, (input.name || "manuscript").slice(0, 180), mime, size, pathname],
  );
  return { id, name: input.name || "manuscript", mime, size };
}

export async function storeFile(input: {
  file: File;
  ownerId: string;
  kind: "cover" | "manuscript" | "avatar" | "studio" | "mimo";
}): Promise<{ id: string; name: string; mime: string; size: number } | null> {
  const { file, ownerId, kind } = input;
  if (!file || typeof file === "string" || file.size === 0) return null;
  const max = kind === "manuscript" ? MAX_MANUSCRIPT_BYTES : MAX_COVER_BYTES;
  if (file.size > max) {
    throw new ApiError(
      `${kind === "manuscript" ? "Manuscript" : "File"} is too large. Limit: ${Math.round(max / 1024 / 1024)} MB.`,
      413,
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sig = magic(bytes);
  const ext = extension(file.name);
  const declared = file.type || "application/octet-stream";
  let storedMime = declared;

  if (kind === "mimo") {
    const imageOk = IMAGE_TYPES.includes(declared) && Boolean(IMAGE_MIME[sig]);
    const videoOk = (sig === "mp4" || sig === "webm") && (declared === "video/mp4" || declared === "video/webm" || declared === "application/octet-stream");
    if (!imageOk && !videoOk) {
      throw new ApiError("Mimo assets must be a PNG, JPG or WebP image, or an MP4 or WebM video.");
    }
    if (videoOk && file.size > MAX_MIMO_VIDEO_BYTES) {
      throw new ApiError("Mimo videos must be 4 MB or smaller so they load quickly. Short, muted loops work best.", 413);
    }
    storedMime = imageOk ? IMAGE_MIME[sig] : sig === "mp4" ? "video/mp4" : "video/webm";
  } else if (kind === "cover" || kind === "avatar" || kind === "studio") {
    if (!IMAGE_TYPES.includes(declared) || !IMAGE_MIME[sig]) {
      throw new ApiError("The cover must be a JPG, PNG, WebP or GIF image.");
    }
    storedMime = IMAGE_MIME[sig];
  } else {
    if (!["pdf", "docx", "doc", "epub", "txt", "rtf"].includes(ext)) {
      throw new ApiError("The manuscript must be a PDF, DOCX, DOC, EPUB, RTF or TXT file.");
    }
    if (IMAGE_MIME[sig]) throw new ApiError("That looks like an image, not a manuscript.");
    if (sig === "zip" && !["docx", "epub"].includes(ext)) throw new ApiError("That ZIP file is not a DOCX or EPUB manuscript.");
    if (sig === "other" && !["txt", "rtf", "doc"].includes(ext)) throw new ApiError("That file does not look like a document.");
    storedMime = DOC_MIME[ext] ?? "application/octet-stream";
    if (!DOC_TYPES[storedMime] && ext !== "rtf") storedMime = "application/octet-stream";
  }

  const id = newId();
  await query(
    "insert into files (id, owner_id, name, mime, size, kind, data) values ($1,$2,$3,$4,$5,$6,$7)",
    [id, ownerId, file.name.slice(0, 180), storedMime, file.size, kind, Buffer.from(bytes)],
  );
  return { id, name: file.name, mime: storedMime, size: file.size };
}
