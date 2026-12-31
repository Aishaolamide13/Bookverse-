import { inflateRawSync } from "node:zlib";

export type ExtractedChapter = { title: string; content: string };

type ZipEntries = Map<string, Buffer>;

function unzip(buf: Buffer): ZipEntries {
  const entries: ZipEntries = new Map();
  let eocd = -1;
  const min = Math.max(0, buf.length - 65_557);
  for (let i = buf.length - 22; i >= min; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return entries;
  const count = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (cdOffset <= 0 || cdOffset >= buf.length) return entries;
  let p = cdOffset;
  for (let n = 0; n < count && p + 46 <= buf.length; n += 1) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    if (localOffset + 30 > buf.length) break;
    const name = buf.subarray(p + 46, p + 46 + nameLen).toString("utf8");
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    if (dataStart + compSize <= buf.length) {
      const raw = buf.subarray(dataStart, dataStart + compSize);
      try {
        entries.set(name, method === 0 ? Buffer.from(raw) : inflateRawSync(raw));
      } catch {
        // One damaged entry should not stop the whole book.
      }
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/** Split a long plain-text book into chapters when it has clear chapter headings. */
export function splitIntoChapters(text: string, fallbackTitle = "Manuscript"): ExtractedChapter[] {
  const clean = text.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").replace(/[ \t]+\n/g, "\n").trim();
  if (!clean) return [];
  const lines = clean.split("\n");
  const headingIndexes: number[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line || line.length > 80) continue;
    if (
      /^(chapter|part|book)\s+([0-9]+|[ivxlcdm]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b[\s\w.:'\u2014\u2013-]{0,60}$/i.test(line) ||
      /^(prologue|epilogue|interlude)\b[\s\w.:'\u2014\u2013-]{0,40}$/i.test(line) ||
      /^[\dIVXLC]+\.?\s+\S.{0,60}$/.test(line)
    ) {
      // A heading must be followed by body text, so a lone line in a dialogue is not treated as one.
      const next = lines.slice(i + 1, i + 4).some((l) => l.trim().length > 0);
      if (next) headingIndexes.push(i);
    }
  }
  if (headingIndexes.length >= 1) {
    const chapters: ExtractedChapter[] = [];
    const firstHeading = headingIndexes[0];
    const preface = lines.slice(0, firstHeading).join("\n").trim();
    if (preface) chapters.push({ title: "Opening", content: preface });
    for (let h = 0; h < headingIndexes.length; h += 1) {
      const start = headingIndexes[h];
      const end = headingIndexes[h + 1] ?? lines.length;
      const title = lines[start].trim().slice(0, 120);
      const content = lines.slice(start + 1, end).join("\n").trim();
      if (content) chapters.push({ title, content });
    }
    if (chapters.length >= 1) return chapters;
  }
  return [{ title: fallbackTitle, content: clean }];
}

function extractDocx(entries: ZipEntries): ExtractedChapter[] | null {
  const xml = entries.get("word/document.xml")?.toString("utf8");
  if (!xml) return null;
  const paragraphs = xml
    .split(/<\/w:p>/)
    .map((chunk) => {
      const withBreaks = chunk
        .replace(/<w:tab\/>/g, "\t")
        .replace(/<w:br\/>/g, "\n")
        .replace(/<\/w:p>/g, "");
      const texts = Array.from(withBreaks.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)).map((m) => decodeXml(m[1]));
      return texts.join("").replace(/\n{3,}/g, "\n\n").trim();
    })
    .filter(Boolean);
  if (!paragraphs.length) return null;
  // Keep heading lines as their own paragraphs so chapter splitting can see them.
  return splitIntoChapters(paragraphs.join("\n\n"), "Manuscript");
}

function htmlToText(html: string): { title: string; paragraphs: string[] } {
  const withoutHidden = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<head[\s\S]*?<\/head>/gi, " ");
  const headingMatch = withoutHidden.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
  const title = headingMatch ? decodeXml(headingMatch[1].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() : "";
  const withBreaks = withoutHidden
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|blockquote|section|article|tr)>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ");
  const paragraphs = decodeXml(withBreaks)
    .split(/\n{2,}|\n/)
    .map((p) => p.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);
  return { title, paragraphs };
}

function resolveZipPath(base: string, href: string): string {
  const cleanHref = decodeURIComponent(href.split("#")[0]);
  const joined = cleanHref.startsWith("/") ? cleanHref.slice(1) : `${base ? `${base}/` : ""}${cleanHref}`;
  const parts: string[] = [];
  for (const part of joined.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

function extractEpub(entries: ZipEntries): ExtractedChapter[] | null {
  const container = entries.get("META-INF/container.xml")?.toString("utf8");
  const opfPath = container?.match(/full-path=["']([^"']+)["']/i)?.[1];
  if (!opfPath) return null;
  const opf = entries.get(opfPath)?.toString("utf8");
  if (!opf) return null;
  const base = opfPath.includes("/") ? opfPath.slice(0, opfPath.lastIndexOf("/")) : "";
  const manifest = new Map<string, string>();
  for (const match of opf.matchAll(/<item\b[^>]*>/gi)) {
    const tag = match[0];
    const id = tag.match(/\bid=["']([^"']+)["']/i)?.[1];
    const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];
    const type = tag.match(/\bmedia-type=["']([^"']+)["']/i)?.[1] ?? "";
    if (id && href && /html|xml/i.test(type)) manifest.set(id, href);
  }
  const spineIds = Array.from(opf.matchAll(/<itemref\b[^>]*\bidref=["']([^"']+)["']/gi)).map((m) => m[1]);
  const chapters: ExtractedChapter[] = [];
  const ids = spineIds.length ? spineIds : Array.from(manifest.keys());
  for (const id of ids) {
    const href = manifest.get(id);
    if (!href) continue;
    const path = resolveZipPath(base, href);
    const html = entries.get(path)?.toString("utf8");
    if (!html) continue;
    const { title, paragraphs } = htmlToText(html);
    // Some EPUBs repeat the chapter heading as the first paragraph. Keep it once.
    if (title && paragraphs[0] && paragraphs[0].replace(/\s+/g, " ").trim().toLowerCase() === title.toLowerCase()) paragraphs.shift();
    const content = paragraphs.join("\n\n").trim();
    if (!content) continue;
    chapters.push({ title: title || `Chapter ${chapters.length + 1}`, content });
  }
  return chapters.length ? chapters : null;
}

function extractRtf(text: string): ExtractedChapter[] | null {
  // Remove font and colour tables, then keep readable text.
  const stripped = text
    .replace(/\{\\\*?[a-z]+[^}]*\}/gi, " ")
    .replace(/\\par[d]?/g, "\n\n")
    .replace(/\\line/g, "\n")
    .replace(/\\tab/g, "\t")
    .replace(/\\'([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\u(-?\d+)\??/g, (_, code: string) => String.fromCharCode(Number(code) < 0 ? Number(code) + 65536 : Number(code)))
    .replace(/\\[a-z]+-?\d* ?/gi, "")
    .replace(/[{}]/g, "");
  const clean = stripped.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (clean.split(/\s+/).filter(Boolean).length < 20) return null;
  return splitIntoChapters(clean, "Manuscript");
}

/* ── Word 97-2003 (.doc): OLE2 compound file + piece table ─────────── */

function readCfbStreams(buf: Buffer): Map<string, Buffer> | null {
  if (buf.length < 512 || buf.readUInt32LE(0) !== 0xe011cfd0 || buf.readUInt32LE(4) !== 0xe11ab1a1) return null;
  const sectorShift = buf.readUInt16LE(0x1e);
  const miniShift = buf.readUInt16LE(0x20);
  if (sectorShift < 7 || sectorShift > 16 || miniShift < 3 || miniShift > sectorShift) return null;
  const sectorSize = 1 << sectorShift;
  const miniSize = 1 << miniShift;
  const numFat = buf.readUInt32LE(0x2c);
  const firstDir = buf.readUInt32LE(0x30);
  const miniCutoff = buf.readUInt32LE(0x38);
  const firstMiniFat = buf.readUInt32LE(0x3c);
  const firstDifat = buf.readUInt32LE(0x44);
  const numDifat = buf.readUInt32LE(0x48);
  const sectorAt = (n: number) => buf.subarray(512 + n * sectorSize, 512 + (n + 1) * sectorSize);
  const END = 0xfffffffe;
  const FREE = 0xffffffff;

  // DIFAT: the first 109 FAT sector numbers sit in the header.
  const fatSectors: number[] = [];
  for (let i = 0; i < 109; i += 1) {
    const s = buf.readUInt32LE(0x4c + i * 4);
    if (s !== FREE && s !== END) fatSectors.push(s);
  }
  let difat = firstDifat;
  for (let n = 0; n < numDifat && difat !== END && difat !== FREE && difat < 0xfffffffa; n += 1) {
    const sec = sectorAt(difat);
    const per = sectorSize / 4 - 1;
    for (let i = 0; i < per; i += 1) {
      const s = sec.readUInt32LE(i * 4);
      if (s !== FREE && s !== END) fatSectors.push(s);
    }
    difat = sec.readUInt32LE(per * 4);
  }
  if (!fatSectors.length) return null;
  const fat: number[] = [];
  for (const s of fatSectors.slice(0, Math.max(numFat, fatSectors.length))) {
    const sec = sectorAt(s);
    if (sec.length < sectorSize) break;
    for (let i = 0; i < sectorSize / 4; i += 1) fat.push(sec.readUInt32LE(i * 4));
  }
  const chain = (start: number, table: number[], limit: number): number[] => {
    const out: number[] = [];
    const seen = new Set<number>();
    let s = start;
    while (s !== END && s !== FREE && s < 0xfffffffa && out.length < limit && !seen.has(s)) {
      seen.add(s);
      out.push(s);
      s = table[s] ?? END;
    }
    return out;
  };
  const readChain = (start: number, table: number[], limit = 1_000_000): Buffer => {
    const parts = chain(start, table, limit).map(sectorAt);
    return Buffer.concat(parts);
  };

  const dir = readChain(firstDir, fat);
  if (dir.length < 128) return null;
  const entries: { name: string; type: number; start: number; size: number }[] = [];
  for (let off = 0; off + 128 <= dir.length; off += 128) {
    const type = dir[off + 0x42];
    if (!type) continue;
    const nameLen = dir.readUInt16LE(off + 0x40);
    const name = dir.subarray(off, off + Math.max(0, Math.min(64, nameLen) - 2)).toString("utf16le");
    const start = dir.readUInt32LE(off + 0x74);
    const size = dir.readUInt32LE(off + 0x78);
    entries.push({ name, type, start, size });
  }
  const root = entries.find((e) => e.type === 5);
  const miniStream = root ? readChain(root.start, fat) : Buffer.alloc(0);
  let miniFat: number[] = [];
  if (firstMiniFat !== END && firstMiniFat !== FREE) {
    const mf = readChain(firstMiniFat, fat);
    for (let i = 0; i + 4 <= mf.length; i += 4) miniFat.push(mf.readUInt32LE(i));
  }
  const readMini = (start: number, size: number): Buffer => {
    const parts: Buffer[] = [];
    let s = start;
    const seen = new Set<number>();
    while (s !== END && s !== FREE && s < 0xfffffffa && !seen.has(s)) {
      seen.add(s);
      parts.push(miniStream.subarray(s * miniSize, (s + 1) * miniSize));
      s = miniFat[s] ?? END;
    }
    return Buffer.concat(parts).subarray(0, size);
  };
  const streams = new Map<string, Buffer>();
  for (const entry of entries) {
    if (entry.type !== 2 || !entry.name || entry.name.startsWith("\u0001") || entry.name.startsWith("\u0005")) continue;
    const data = entry.size < miniCutoff && miniStream.length ? readMini(entry.start, entry.size) : readChain(entry.start, fat).subarray(0, entry.size);
    streams.set(entry.name, data);
  }
  return streams;
}

/** Real text extraction for Word 97-2003 binary .doc files (piece table). Null when the file is not a Word document. */
function extractLegacyDoc(buf: Buffer): ExtractedChapter[] | null {
  const streams = readCfbStreams(buf);
  const word = streams?.get("WordDocument");
  if (!streams || !word || word.length < 0x1aa) return null;
  if (word.readUInt16LE(0) !== 0xa5ec) return null;
  const flags = word.readUInt16LE(0x0a);
  const table = streams.get(flags & 0x0200 ? "1Table" : "0Table") ?? streams.get("0Table") ?? streams.get("1Table");
  if (!table) return null;
  const ccpText = word.readUInt32LE(0x4c);
  const fcClx = word.readUInt32LE(0x01a2);
  const lcbClx = word.readUInt32LE(0x01a6);
  if (!lcbClx || fcClx + lcbClx > table.length) return null;

  // Clx is a run of Prc blocks (0x01) then one Pcdt block (0x02).
  let p = fcClx;
  const end = fcClx + lcbClx;
  while (p < end && table[p] === 0x01) {
    if (p + 3 > end) return null;
    p += 3 + table.readUInt16LE(p + 1);
  }
  if (p + 5 > end || table[p] !== 0x02) return null;
  const lcb = table.readUInt32LE(p + 1);
  const plc = p + 5;
  if (plc + lcb > end || lcb < 16) return null;
  const pieces = Math.floor((lcb - 4) / 12);
  if (pieces < 1) return null;
  const cpAt = (i: number) => table.readUInt32LE(plc + i * 4);
  const pcdAt = (i: number) => plc + (pieces + 1) * 4 + i * 8;

  const out: string[] = [];
  let total = 0;
  for (let i = 0; i < pieces; i += 1) {
    const cpStart = cpAt(i);
    const cpEnd = cpAt(i + 1);
    const count = cpEnd - cpStart;
    if (count <= 0 || cpStart >= ccpText) continue;
    const take = Math.min(count, ccpText - cpStart);
    const pcd = pcdAt(i);
    if (pcd + 8 > table.length) break;
    const rawFc = table.readUInt32LE(pcd + 2);
    if (rawFc & 0x40000000) {
      const off = (rawFc & 0x3fffffff) >>> 1;
      const slice = word.subarray(off, Math.min(word.length, off + take));
      out.push(slice.toString("latin1"));
    } else {
      const off = rawFc & 0x3fffffff;
      const slice = word.subarray(off, Math.min(word.length, off + take * 2));
      out.push(slice.toString("utf16le"));
    }
    total += take;
    if (total >= ccpText) break;
  }
  let text = out.join("");
  // Field instructions live between 0x13 and 0x15; keep only the field result.
  text = text.replace(/\x13[^\x14\x15]*\x14?/g, "").replace(/\x15/g, "");
  text = text
    .replace(/\r\n?/g, "\n")
    .replace(/\x0b/g, "\n")
    .replace(/\x0c/g, "\n\n")
    .replace(/\x07/g, "\t")
    .replace(/[\x00-\x08\x0e-\x1f]/g, "")
    .replace(/\u0000/g, "")
    .trim();
  if (!text) return null;
  return splitIntoChapters(text, "Manuscript");
}

export function isReadableManuscript(mime: string, name: string): boolean {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return (
    mime.startsWith("text/") ||
    mime === "application/rtf" ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mime === "application/epub+zip" ||
    mime === "application/msword" ||
    ["txt", "rtf", "docx", "epub", "doc"].includes(ext)
  );
}

/**
 * Turn any supported manuscript file into chapters that the in-app reader can show.
 * PDF is handled by the reader's PDF viewer and returns null here.
 */
export function extractBookChapters(mime: string, name: string, bytes: Uint8Array): ExtractedChapter[] | null {
  const buf = Buffer.from(bytes);
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  try {
    if (mime === "application/pdf" || ext === "pdf") return null;

    const docxMime = mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || ext === "docx";
    if (docxMime) {
      const chapters = extractDocx(unzip(buf));
      if (chapters?.length) return chapters;
    }
    const epubMime = mime === "application/epub+zip" || ext === "epub";
    if (epubMime) {
      const chapters = extractEpub(unzip(buf));
      if (chapters?.length) return chapters;
    }
    if (mime === "application/rtf" || ext === "rtf") {
      const chapters = extractRtf(buf.toString("latin1"));
      if (chapters?.length) return chapters;
    }
    if (mime === "application/msword" || ext === "doc") {
      const chapters = extractLegacyDoc(buf);
      if (chapters?.length) return chapters;
    }
    if (mime.startsWith("text/") || ext === "txt" || ext === "md") {
      const chapters = splitIntoChapters(buf.toString("utf8"), "Manuscript");
      if (chapters.length) return chapters;
    }
  } catch {
    return null;
  }
  return null;
}
