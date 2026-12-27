"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GENRES } from "@/lib/constants";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";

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
  cover_file_id: string | null;
  manuscript_file_id: string | null;
  manuscript_name: string;
  status: string;
};

const MAX_COVER = 5 * 1024 * 1024;
const MAX_MANUSCRIPT = 25 * 1024 * 1024;

export function BookForm({ book }: { book?: BookForForm }) {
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
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [manuscriptFile, setManuscriptFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(book?.cover_file_id ? `/api/files/${book.cover_file_id}` : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const manuscriptInput = useRef<HTMLInputElement>(null);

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
    setError("");
    setManuscriptFile(file);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!title.trim()) return setError("Give the book a title.");
    if (description.trim().length < 30) return setError("Write at least 30 characters of description.");
    if (!isFree && (!price || Number(price) < 100)) return setError("Set a price of at least ₦100, or mark the book free.");
    setBusy(true);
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
      if (coverFile) form.set("cover", coverFile);
      if (manuscriptFile) form.set("manuscript", manuscriptFile);

      const res = await fetch(book ? `/api/books/${book.id}` : "/api/books", {
        method: book ? "PATCH" : "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save the book.");
      setSaved(true);
      router.push("/dashboard/books");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the book.");
      setBusy(false);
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
              <input id="tags" className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="family, Lagos, literary" maxLength={200} />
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

        <div className="card card-pad stack" style={{ gap: 12 }}>
          <h2 style={{ fontSize: 23 }}>Price</h2>
          <div className="row wrap" style={{ gap: 10 }}>
            <button type="button" className={`tag ${isFree ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => setIsFree(false)}>Paid book</button>
            <button type="button" className={`tag ${isFree ? "" : "tag-plain"}`} style={{ cursor: "pointer" }} onClick={() => setIsFree(true)}>Free book</button>
          </div>
          {!isFree ? (
            <div className="field" style={{ maxWidth: 260 }}>
              <label className="label" htmlFor="price">Price in Naira</label>
              <div className="row">
                <span style={{ fontFamily: "var(--font-display)", fontSize: 22 }}>₦</span>
                <input id="price" className="input" type="number" min={100} step="50" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="3500" />
              </div>
              <span className="hint">Minimum ₦100. Authors receive 85% of each sale (test-mode ledger).</span>
            </div>
          ) : (
            <p className="small muted">Free books are open to every signed-in reader. You keep full rights.</p>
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
            <span className="tiny muted">Your manuscript is stored privately. Only you and readers who pay can download it.</span>
          </div>
        </div>

        {error && <div className="notice notice-bad">{error}</div>}
        {saved && <div className="notice notice-good">Saved. Taking you to your books…</div>}
        <button className="btn btn-lg btn-block" type="submit" disabled={busy}>
          {busy ? (
            <>
              <Mascot size={20} mood="think" /> Saving…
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
