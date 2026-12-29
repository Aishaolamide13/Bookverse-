import { get, put } from "@vercel/blob";
import { MAX_MANUSCRIPT_BYTES } from "./uploads";

/**
 * Manuscripts larger than a serverless request can carry go to Vercel Blob.
 * The store is private, so a blob URL alone gives no access: every read goes
 * through /api/files/[id], which checks ownership or payment first.
 */
export function blobConfigured(): boolean {
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) return true;
  // Vercel Blob stores connected from the dashboard use short-lived OIDC tokens
  // with the store ID instead of a read-write token.
  return Boolean(process.env.BLOB_STORE_ID?.trim() && process.env.VERCEL_OIDC_TOKEN?.trim());
}

export const MANUSCRIPT_CONTENT_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/epub+zip",
  "text/plain",
  "application/rtf",
];

export function manuscriptBlobPath(ownerId: string, name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-120) || "manuscript";
  return `manuscripts/${ownerId}/${Date.now().toString(36)}-${safe}`;
}

export async function putPrivateManuscript(input: {
  pathname: string;
  bytes: Uint8Array;
  mime: string;
}): Promise<{ pathname: string; url: string }> {
  const blob = await put(input.pathname, Buffer.from(input.bytes), {
    access: "private",
    contentType: input.mime,
    addRandomSuffix: false,
  });
  return { pathname: blob.pathname, url: blob.url };
}

export async function readPrivateBlob(pathname: string): Promise<{
  stream: ReadableStream<Uint8Array>;
  contentType: string;
} | null> {
  const result = await get(pathname, { access: "private" });
  if (!result || result.statusCode !== 200) return null;
  return { stream: result.stream as ReadableStream<Uint8Array>, contentType: result.blob.contentType };
}

export { MAX_MANUSCRIPT_BYTES };
