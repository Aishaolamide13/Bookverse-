"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { GENRES } from "@/lib/constants";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";
import { MIN_DESCRIPTION, publishProblems } from "@/lib/books";
import { emitMimoEvent } from "@/components/mimo/MimoContext";

type Sample = { title: string; content: string };

export type BookForForm = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  genre: string;
  tags: string[];
  language: string;
  price_kobo: number;
  is_free: boolean;
  pages: number;
  samples: Sample[];
  chapters: Sample[];
  allow_download: boolean;
  cover_file_id: string | null;
  manuscript_file_id: string | null;
  manuscript_name: string;
  status: string;
};

const MAX_COVER = 5 * 1024 * 1024;
const MAX_MANUSCRIPT = 25 * 1024 * 1024;

function sendBook(
  url: string,
  method: "POST" | "PATCH",
  form: FormData,
  onProgress: (percent: number) => void,
): Promise<{ id?: string; slug?: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.timeout = 180_000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      let data: { error?: string; id?: string; slug?: string } = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        data = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve(data);
        return;
      }
      if (xhr.status === 413) {
        reject(new Error("This file is too large for the server. Try a smaller manuscript, or upload the manuscript from the book page."));
        return;
      }
      reject(new Error(data.error || `Could not save the book (error ${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("The upload was interrupted. Check your connection and try again."));
    xhr.ontimeout = () => reject(new Error("The upload took too long. Try again, or use a smaller manuscript."));
    xhr.onabort = () => reject(new Error("The upload was cancelled."));
    xhr.send(form);
  });
}

export function BookForm({
  book,
  ownerId,
  blobUploads = false,
}: {
  book?: BookForForm;
  ownerId?: string;
  blobUploads?: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(book?.title ?? "");
  const [subtitle, setSubtitle] = useState(book?.subtitle ?? "");
  const [description, setDescription] = useState(book?.description ?? "");
  const [genre, setGenre] = useState(book?.genre ?? "Literary Fiction");
  const [tags, setTags] = useState((book?.tags ?? []).join(", "));
  const [language, setLanguage] = useState(book?.language ?? "English");
  const [pages, setPages] = useState(book?.pages ? String(book.pages) : "");
  const [price, setPrice] = useState(book && book.price_kobo ? String(book.price_kobo / 100) : "");
  const [isFree, setIsFree] = useState(book?.is_free ?? false);
  const [samples, setSamples] = useState<Sample[]>(book?.samples?.length ? book.samples : [{ title: "Chapter one", content: "" }]);
  const [chapters, setChapters] = useState<Sample[]>(book?.chapters ?? []);
  const [allowDownload, setAllowDownload] = useState(book?.allow_download ?? false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [manuscriptFile, setManuscriptFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(book?.cover_file_id ? `/api/files/${book.cover_file_id}` : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const manuscriptInput = useRef<HTMLInputElement>(null);
  const problems = publishProblems({
    title,
    description,
    cover_file_id: coverFile ? "new" : book?.cover_file_id ?? null,
    manuscript_file_id: manuscriptFile ? "new" : book?.manuscript_file_id ?? null,
    samples: samples.filter((s) => s.content.trim()),
  });

  function pickCover(file: File | undefined) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Cover must be a JPG, PNG, WebP or GIF.");
      return;
    }
    if (file.size > MAX_COVER) {
      setError("Cover must be 5 MB or smaller.");
      return;
    }
    setError("");
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  }

  function pickManuscript(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_MANUSCRIPT) {
      setError("Manuscript must be 25 MB or smaller.");
      return;
    }
    if (!/\.(pdf|docx|doc|epub|txt|rtf)$/i.test(file.name)) {
      setError("Manuscript must be a PDF, DOCX, DOC, EPUB, RTF or TXT file.");
      return;
    }
    setError("");
    setManuscriptFile(file);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!title.trim()) return setError("Give the book a title.");
    if (description.trim().length < MIN_DESCRIPTION) return setError(`Write at least ${MIN_DESCRIPTION} characters of description so readers know what the book is about.`);
    if (!isFree && (!price || Number(price) < 100)) return setError("Set a price of at least ₦100, or mark the book free.");
    setBusy(true);
    setProgress(0);
    try {
      const form = new FormData();
      form.set("title", title);
      form.set("subtitle", subtitle);
      form.set("description", description);
      form.set("genre", genre);
      form.set("tags", tags);
      form.set("language", language);
      form.set("pages", pages || "0");
      form.set("is_free", String(isFree));
      form.set("price", price || "0");
      form.set("samples", JSON.stringify(samples.filter((s) => s.content.trim())));
      form.set("chapters", JSON.stringify(chapters.filter((s) => s.content.trim())));
      form.set("allow_download", String(allowDownload));
      if (coverFile) form.set("cover", coverFile);
      if (manuscriptFile) {
        // Large manuscripts go straight to private Blob, so a serverless
        // function body limit cannot reject them.
        if (blobUploads && ownerId && manuscriptFile.size > 3_500_000) {
          setProgress(1);
          const blob = await upload(
            `manuscripts/${ownerId}/${Date.now().toString(36)}-${manuscriptFile.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100)}`,
            manuscriptFile,
            {
              access: "private",
              handleUploadUrl: "/api/uploads/blob",
              onUploadProgress: (event) => setProgress(Math.max(1, Math.round(event.percentage * 0.9))),
            },
          );
          form.set("manuscript_pathname", blob.pathname);
          form.set("manuscript_name", manuscriptFile.name);
          form.set("manuscript_size", String(manuscriptFile.size));
        } else {
          form.set("manuscript", manuscriptFile);
        }
      }

      await sendBook(book ? `/api/books/${book.id}` : "/api/books", book ? "PATCH" : "POST", form, setProgress);
      setSaved(true);
      emitMimoEvent("upload_success");
      router.push("/dashboard/books");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the book.");
      emitMimoEvent("failed_upload");
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <form onSubmit={submit} className="grid" style={{ gridTemplateColumns: "minmax(0,1.5fr) minmax(280px,0.8fr)", gap: 22, alignItems: "start" }}>
      <div className="stack" style={{ gap: 18 }}>
        <div className="card card-pad stack" style={{ gap: 15 }}>
          <h2 style={{ fontSize: 23 }}>The book</h2>
          <div className="field">
            <label className="label" htmlFor="title">Title</label>
            <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required placeholder="The Salt Road" />
          </div>
          <div className="field">
            <label className="label" htmlFor="subtitle">Subtitle <span className="muted">(optional)</span></label>
            <input id="subtitle" className="input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={200} placeholder="A novel of inheritance and return" />
          </div>
          <div className="field">
            <label className="label" htmlFor="description">Description</label>
            <textarea id="description" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} rows={6} maxLength={8000} required placeholder="What is this book about? Who is it for? Write the way you would tell a friend." />
            <span className="hint">{description.length} / 8000 · This appears on the book page.</span>
          </div>
          <div className="grid grid-2" style={{ gap: 14 }}>
            <div className="field">
              <label className="label" htmlFor="genre">Genre</label>
              <select id="genre" className="select" value={genre} onChange={(e) => setGenre(e.target.value)}>
                {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="language">Language</label>
              <input id="language" className="input" value={language} onChange={(e) => setLanguage(e.target.value)} maxLength={40} />
            </div>
          </div>
          <div className="grid grid-2" style={{ gap: 14 }}>
            <div className="field">
              <label className="label" htmlFor="tags">Tags <span className="muted">(comma separated)</span></label>
              <input id="tags" className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="family, secrets, literary" maxLength={200} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pages">Pages <span className="muted">(optional)</span></label>
              <input id="pages" className="input" type="number" min={0} max={5000} value={pages} onChange={(e) => setPages(e.target.value)} placeholder="320" />
            </div>
          </div>
        </div>

        <div className="card card-pad stack" style={{ gap: 14 }}>
          <div className="spread">
            <h2 style={{ fontSize: 23 }}>Sample chapters</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSamples((s) => [...s, { title: `Chapter ${s.length + 1}`, content: "" }])}
              disabled={samples.length >= 4}
            >
              <Icon name="plus" size={14} /> Add chapter
            </button>
          </div>
          <p className="hint">Readers get a taste before they buy. Paste up to four short excerpts (max 30k characters each).</p>
          {samples.map((sample, i) => (
            <div key={i} className="soft" style={{ padding: 14 }}>
              <div className="row" style={{ marginBottom: 8 }}>
                <input
                  className="input"
                  style={{ background: "#fffdf8" }}
                  value={sample.title}
                  onChange={(e) => setSamples((s) => s.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  placeholder={`Chapter ${i + 1}`}
                  maxLength={120}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Remove sample chapter"
                  onClick={() => setSamples((s) => (s.length === 1 ? [{ title: "Chapter one", content: "" }] : s.filter((_, j) => j !== i)))}
                >
                  <Icon name="trash" size={15} />
                </button>
              </div>
              <textarea
                className="textarea"
                rows={5}
                value={sample.content}
                onChange={(e) => setSamples((s) => s.map((x, j) => (j === i ? { ...x, content: e.target.value } : x)))}
                placeholder="Paste the opening of the chapter…"
                maxLength={30000}
              />
            </div>
          ))}
        </div>

        <div className="card card-pad stack" style={{ gap: 14 }}>
          <div className="spread">
            <h2 style={{ fontSize: 23 }}>Read inside BookVerse</h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setChapters((c) => [...c, { title: `Chapter ${c.length + 1}`, content: "" }])}
              disabled={chapters.length >= 40}
            >
              <Icon name="plus" size={14} /> Add chapter
            </button>
          </div>
          <p className="hint">
            Paste the full book here, chapter by chapter, so readers can read it page by page inside the app. Optional. If you leave this empty, readers see the manuscript file you uploaded.
          </p>
          {chapters.map((chapter, i) => (
            <div key={i} className="soft" style={{ padding: 14 }}>
              <div className="row" style={{ marginBottom: 8 }}>
                <input
                  className="input"
                  style={{ background: "var(--paper)" }}
                  value={chapter.title}
                  onChange={(e) => setChapters((c) => c.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  placeholder={`Chapter ${i + 1}`}
                  maxLength={120}
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Remove chapter"
                  onClick={() => setChapters((c) => c.filter((_, j) => j !== i))}
                >
                  <Icon name="trash" size={15} />
                </button>
              </div>
              <textarea
                className="textarea"
                rows={5}
                value={chapter.content}
                onChange={(e) => setChapters((c) => c.map((x, j) => (j === i ? { ...x, content: e.target.value } : x)))}
                placeholder="Paste the chapter text…"
                maxLength={60000}
              />
            </div>
          ))}
          <label className="row small" style={{ gap: 8, alignItems: "flex-start" }}>
            <input type="checkbox" checked={allowDownload} onChange={(e) => setAllowDownload(e.target.checked)} style={{ marginTop: 3 }} />
            <span>
              <b>Let readers download my manuscript file</b>
              <span className="tiny muted" style={{ display: "block", marginTop: 2 }}>
                Off by default. When off, readers can read the book inside BookVerse but cannot download the file.
              </span>
            </span>
          </label>
        </div>

        <div className="card card-pad stack" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 23 }}>Price</h2>
          <div className="row wrap" style={{ gap: 10 }}>
            <button type="button" className={`tag ${isFree ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => setIsFree(false)}>Paid book</button>
            <button type="button" className={`tag ${isFree ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => setIsFree(true)}>Free book</button>
          </div>
          {!isFree ? (
            <div className="field" style={{ maxWidth: 260 }}>
              <label className="label" htmlFor="price">Your price</label>
              <div className="row">
                <span style={{ fontFamily: "var(--font-display)", fontSize: 22 }}>₦</span>
                <input id="price" className="input" type="number" min={100} step="50" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="3500" />
              </div>
              <span className="hint">Authors receive 85% of each sale; BookVerse keeps 15%. Prices show in Naira.</span>
            </div>
          ) : (
            <p className="small muted">Free books: every signed-in reader can read and download the full manuscript. You keep full rights.</p>
          )}
        </div>
      </div>

      <div className="stack" style={{ gap: 18, position: "sticky", top: 20 }}>
        <div className="card card-pad stack" style={{ gap: 14 }}>
          <h2 style={{ fontSize: 21 }}>Cover & manuscript</h2>
          <div className="book-cover" style={{ width: "100%", maxWidth: 230, margin: "0 auto" }}>
            {coverPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={coverPreview} alt="Cover preview" />
            ) : (
              <div className="cover-art" style={{ background: "linear-gradient(150deg,#7B4B32,#C59B6D,#F4E5CF)" }}>
                <div className="cover-title">{title || "Your title"}</div>
                <div className="cover-author">Cover preview</div>
              </div>
            )}
          </div>
          <input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => pickCover(e.target.files?.[0])} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => coverInput.current?.click()}>
            <Icon name="upload" size={14} /> {coverPreview ? "Replace cover" : "Upload cover"}
          </button>
          <span className="hint" style={{ textAlign: "center" }}>JPG, PNG, WebP or GIF · max 5 MB</span>
          <hr className="hr" />
          <input ref={manuscriptInput} type="file" accept=".pdf,.docx,.doc,.epub,.txt,.rtf" hidden onChange={(e) => pickManuscript(e.target.files?.[0])} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => manuscriptInput.current?.click()}>
            <Icon name="book" size={14} /> {manuscriptFile ? "Change manuscript" : "Upload manuscript"}
          </button>
          <div className="tiny muted" style={{ textAlign: "center" }}>
            {manuscriptFile?.name || book?.manuscript_name || "No manuscript yet"} · PDF, DOCX, DOC, EPUB, RTF or TXT · max 25 MB
          </div>
          <hr className="hr" />
          <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
            <Icon name="shield" size={15} style={{ color: "var(--sage)", flex: "none", marginTop: 2 }} />
            <span className="tiny muted">Your manuscript is stored privately. Only you and readers who pay can open it. Downloads stay off unless you allow them.</span>
          </div>
        </div>

        <div className={`card card-pad stack ${problems.length ? "" : "check-ok"}`} style={{ gap: 8, padding: 16 }}>
          <b className="small">Ready to publish?</b>
          {problems.length === 0 ? (
            <span className="small ready-line"><Icon name="check" size={14} /> This book meets all publishing rules.</span>
          ) : (
            <>
              <span className="tiny muted">A book can be saved as a draft at any time. It needs all of these before it can be published:</span>
              <ul className="check-list">
                {problems.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </>
          )}
          <span className="tiny muted">Publishing rules: cover, a description of at least {MIN_DESCRIPTION} characters, the full manuscript and one sample chapter with text. Paid books stay locked until Paystack confirms payment; sample chapters stay free for everyone.</span>
        </div>

        {error && <div className="notice notice-bad">{error}</div>}
        {saved && <div className="notice notice-good">Saved. Taking you to your books…</div>}
        {busy && progress !== null && (
          <div className="card card-pad" style={{ padding: 14 }}>
            <div className="spread" style={{ marginBottom: 7 }}>
              <span className="small" style={{ fontWeight: 600 }}>
                {progress < 100 ? "Uploading your files…" : "Saving your book…"}
              </span>
              <span className="tiny muted">{progress}%</span>
            </div>
            <div className="meter"><span style={{ width: `${Math.max(4, progress)}%` }} /></div>
            <div className="tiny muted" style={{ marginTop: 7 }}>Keep this page open. Large manuscripts can take a minute.</div>
          </div>
        )}
        <button className="btn btn-lg btn-block" type="submit" disabled={busy}>
          {busy ? (
            <>
              <Mascot size={20} mood="think" /> {progress !== null && progress < 100 ? `Uploading ${progress}%` : "Saving…"}
            </>
          ) : (
            <>{book ? "Save changes" : "Save as draft"} <Icon name="check" size={16} /></>
          )}
        </button>
        <p className="tiny muted center">
          {book ? "Publishing is controlled from My books." : "You can preview and publish after saving."}
        </p>
      </div>
    </form>
  );
}
