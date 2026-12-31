"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { localPrice, type CurrencyCode } from "@/lib/currency";

type Chapter = { title: string; content: string };

type Book = {
  id: string;
  title: string;
  slug: string;
  authorName: string;
  isFree: boolean;
  priceKobo: number;
  currency: CurrencyCode;
  pages: number;
  manuscriptFileId: string | null;
  manuscriptName: string;
  manuscriptMime: string;
  allowDownload: boolean;
  samples: Chapter[];
  chapters: Chapter[];
};

type ReaderTheme = "paper" | "sepia" | "night";

const THEMES: { id: ReaderTheme; label: string; note: string; swatch: string[] }[] = [
  { id: "paper", label: "Light", note: "Bright paper", swatch: ["#FAF5EA", "#2B2118", "#6E1F2C"] },
  { id: "sepia", label: "Light brown", note: "Warm sepia", swatch: ["#F0E0C4", "#3A2A1B", "#8E5B16"] },
  { id: "night", label: "Dark", note: "Night reading", swatch: ["#15130F", "#E9DFCE", "#E0A83A"] },
];

const THEME_KEY = "bv_reader_theme";
const FONT_KEY = "bv_reader_font";

const READABLE_MIMES = [
  "application/rtf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/epub+zip",
  "application/msword",
];
const READABLE_EXT = ["txt", "rtf", "docx", "epub", "doc", "md"];

export function ReaderClient({
  book,
  access,
  signedIn,
  initialPercent,
  initialChapter,
}: {
  book: Book;
  access: boolean;
  signedIn: boolean;
  initialPercent: number;
  initialChapter: number;
}) {
  const hasPasted = access && book.chapters.length > 0;
  const canShowManuscript = access && Boolean(book.manuscriptFileId);
  const canDownload = canShowManuscript && book.allowDownload;
  const mime = (book.manuscriptMime || "").toLowerCase();
  const ext = (book.manuscriptName || "").split(".").pop()?.toLowerCase() ?? "";
  const isPdf = mime === "application/pdf" || ext === "pdf";
  const isReadable = !isPdf && (mime.startsWith("text/") || READABLE_MIMES.includes(mime) || READABLE_EXT.includes(ext));

  const [theme, setTheme] = useState<ReaderTheme>("paper");
  const [fontSize, setFontSize] = useState(19);
  const [panelOpen, setPanelOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [showFile, setShowFile] = useState(!hasPasted);
  const [fileChapters, setFileChapters] = useState<Chapter[] | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [chapter, setChapter] = useState(initialChapter);
  const [percent, setPercent] = useState(initialPercent);
  const [saved, setSaved] = useState("");
  const lastSent = useRef(0);
  const requestedRef = useRef(false);

  const fileMode = canShowManuscript && (!hasPasted || showFile);
  const pdfMode = fileMode && isPdf;
  const textFileMode = fileMode && isReadable;
  const unsupportedMode = fileMode && !isPdf && !isReadable;
  const baseChapters = hasPasted ? book.chapters : access ? [] : book.samples;
  const activeChapters = textFileMode ? fileChapters ?? [] : pdfMode || unsupportedMode ? [] : baseChapters;
  const fullBook = access && activeChapters.length > 0;
  const safeIndex = Math.min(Math.max(0, chapter), Math.max(0, activeChapters.length - 1));
  const current = activeChapters[safeIndex];

  // Restore the saved reading appearance.
  useEffect(() => {
    try {
      const t = window.localStorage.getItem(THEME_KEY);
      if (t === "paper" || t === "sepia" || t === "night") setTheme(t);
      const f = Number(window.localStorage.getItem(FONT_KEY));
      if (Number.isFinite(f) && f >= 16 && f <= 28) setFontSize(f);
    } catch {
      // The default light theme works without storage.
    }
  }, []);

  function applyTheme(next: ReaderTheme) {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // Theme still applies for this visit.
    }
  }

  function changeSize(delta: number) {
    setFontSize((currentSize) => {
      const next = Math.min(28, Math.max(16, currentSize + delta));
      try {
        window.localStorage.setItem(FONT_KEY, String(next));
      } catch {
        // Size still applies for this visit.
      }
      return next;
    });
  }

  // Close open panels with Escape.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPanelOpen(false);
        setChaptersOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Load the uploaded manuscript as readable chapters when needed.
  useEffect(() => {
    if (!textFileMode || fileChapters !== null || requestedRef.current) return;
    requestedRef.current = true;
    let alive = true;
    setFileLoading(true);
    setFileError("");
    fetch(`/api/books/${book.id}/content`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not open the book text.");
        return Array.isArray(data.chapters) ? (data.chapters as Chapter[]) : [];
      })
      .then((list) => {
        if (!alive) return;
        if (!list.length) {
          setFileError("This book has no readable text yet.");
          setFileChapters([]);
        } else {
          setFileChapters(list);
          setChapter((c) => Math.min(c, list.length - 1));
        }
      })
      .catch((err) => {
        if (!alive) return;
        setFileError(err instanceof Error ? err.message : "Could not open the book text.");
        setFileChapters([]);
      })
      .finally(() => {
        if (alive) setFileLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [textFileMode, fileChapters, book.id]);

  const saveProgress = useCallback(
    async (value: number, chap: number) => {
      if (!signedIn) return;
      if (Date.now() - lastSent.current < 1800) return;
      lastSent.current = Date.now();
      try {
        const res = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookId: book.id, percent: value, chapter: chap }),
        });
        if (res.ok) {
          setPercent((p) => Math.max(p, value));
          setSaved("Progress saved");
          window.setTimeout(() => setSaved(""), 2200);
        }
      } catch {
        // Progress is a comfort, not a blocker.
      }
    },
    [book.id, signedIn],
  );

  useEffect(() => {
    if (!current || !activeChapters.length || pdfMode || unsupportedMode) return;
    const base = Math.round((safeIndex / activeChapters.length) * 100);
    void saveProgress(base, safeIndex);
  }, [safeIndex, current, activeChapters.length, pdfMode, unsupportedMode, saveProgress]);

  const paragraphs = useMemo(() => (current?.content ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean), [current]);
  const words = useMemo(() => (current?.content ?? "").split(/\s+/).filter(Boolean).length, [current]);

  function selectChapter(index: number) {
    setChapter(index);
    setChaptersOpen(false);
  }

  function switchFile(next: boolean) {
    setShowFile(next);
    setChapter(0);
    setPanelOpen(false);
    setChaptersOpen(false);
  }

  function nextChapter() {
    if (safeIndex < activeChapters.length - 1) {
      const next = safeIndex + 1;
      setChapter(next);
      void saveProgress(Math.round((next / activeChapters.length) * 100), next);
    } else {
      void saveProgress(access ? 100 : Math.max(percent, 100), safeIndex);
      if (access) setSaved("Finished. Progress saved.");
    }
  }

  const progressPercent = Math.max(percent, fullBook ? Math.round(((safeIndex + 1) / activeChapters.length) * 100) : percent);
  const mobileChapterLabel = fullBook ? `Chapter ${safeIndex + 1} of ${activeChapters.length}` : access ? "Reading" : "Free sample";

  return (
    <div className="rd" data-rd-theme={theme}>
      <header className="rd-bar">
        <div className="rd-bar-in">
          <Link href={`/books/${book.slug}`} className="rd-back" aria-label="Back to the book page">
            <Icon name="back" size={18} />
            <span>Book</span>
          </Link>
          <div className="rd-title">
            <b>{book.title}</b>
            <span>{book.authorName}</span>
          </div>
          <div className="rd-tools">
            {fullBook && (
              <button type="button" className="rd-tool rd-chapters-btn" onClick={() => setChaptersOpen(true)} aria-label="Open chapters">
                <Icon name="menu" size={17} />
                <span>Chapters</span>
              </button>
            )}
            <div className="rd-aa-wrap">
              <button
                type="button"
                className={`rd-tool ${panelOpen ? "is-on" : ""}`}
                onClick={() => setPanelOpen((v) => !v)}
                aria-expanded={panelOpen}
                aria-label="Reading settings: theme and text size"
                title="Theme and text size"
              >
                <span className="rd-aa">Aa</span>
              </button>
              {panelOpen && (
                <div className="rd-pop" role="dialog" aria-label="Reading settings">
                  <div className="rd-pop-label">Reading theme</div>
                  <div className="rd-theme-grid" role="radiogroup" aria-label="Reading theme">
                    {THEMES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={theme === item.id}
                        className={`rd-theme-btn ${theme === item.id ? "on" : ""}`}
                        onClick={() => applyTheme(item.id)}
                      >
                        <span className="rd-swatch" aria-hidden="true">
                          {item.swatch.map((c, i) => (
                            <i key={i} style={{ background: c }} />
                          ))}
                        </span>
                        <b>{item.label}</b>
                        <em>{item.note}</em>
                      </button>
                    ))}
                  </div>
                  <div className="rd-pop-label" style={{ marginTop: 12 }}>Text size</div>
                  <div className="rd-size-row">
                    <button type="button" onClick={() => changeSize(-1)} disabled={fontSize <= 16} aria-label="Smaller text">A−</button>
                    <span>{fontSize} px</span>
                    <button type="button" onClick={() => changeSize(1)} disabled={fontSize >= 28} aria-label="Larger text">A+</button>
                  </div>
                </div>
              )}
            </div>
            {canDownload && (
              <a
                className="rd-tool"
                href={`/api/files/${book.manuscriptFileId}?download=1`}
                aria-label="Download the book file"
                title="Download"
              >
                <Icon name="download" size={17} />
              </a>
            )}
          </div>
        </div>
        {fullBook && (
          <div className="rd-bar-progress" aria-hidden="true">
            <span style={{ width: `${Math.max(2, Math.round(((safeIndex + 1) / activeChapters.length) * 100))}%` }} />
          </div>
        )}
      </header>

      {panelOpen && <div className="rd-overlay" onClick={() => setPanelOpen(false)} aria-hidden="true" />}

      <div className="rd-wrap">
        <aside className="rd-side">
          <div className="rd-card">
            <div className="rd-card-k">Your progress</div>
            <div className="rd-meter"><span style={{ width: `${Math.min(100, progressPercent)}%` }} /></div>
            <div className="rd-row-split">
              <span>{percent}% read</span>
              <span>{saved || (signedIn ? "Saves automatically" : "Sign in to save your place")}</span>
            </div>
          </div>

          {hasPasted && canShowManuscript && (
            <div className="rd-card rd-switch" role="group" aria-label="What to read">
              <button type="button" className={!showFile ? "on" : ""} onClick={() => switchFile(false)}>
                Book chapters
              </button>
              <button type="button" className={showFile ? "on" : ""} onClick={() => switchFile(true)}>
                Original file
              </button>
            </div>
          )}

          {activeChapters.length > 0 && (
            <div className="rd-card rd-chapters">
              <div className="rd-card-k">{fullBook ? (textFileMode ? "Chapters from the file" : "Chapters") : "Free sample"}</div>
              <div className="rd-chapter-list">
                {activeChapters.map((item, i) => (
                  <button
                    key={`${item.title}-${i}`}
                    type="button"
                    className={`rd-chapter-btn ${i === safeIndex ? "on" : ""}`}
                    onClick={() => selectChapter(i)}
                  >
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    <em>{item.title}</em>
                  </button>
                ))}
              </div>
            </div>
          )}

          {access ? (
            <div className="rd-card rd-note">
              <b>Full access</b>
              <p>
                {canDownload
                  ? "Read the whole book here at any time, or download the file. Your access never expires."
                  : "Read the whole book here inside BookVerse, chapter by chapter. This author has not turned on downloads."}
              </p>
            </div>
          ) : (
            <div className="rd-card rd-buy">
              <Mascot size={54} mood="wave" />
              <b>Enjoying the sample?</b>
              <p>Get the full book and keep your place.</p>
              <Link href={`/books/${book.slug}`} className="rd-next rd-next--sm">
                {book.isFree ? "Open this free book" : `Buy for ${localPrice(book.priceKobo, book.currency)}`}
              </Link>
            </div>
          )}
        </aside>

        <main className="rd-main">
          {pdfMode ? (
            <div className="rd-panel rd-pdfpanel">
              <div className="rd-panel-head">
                <div>
                  <div className="rd-kicker">Read in BookVerse</div>
                  <b>{book.manuscriptName || "Manuscript"}</b>
                </div>
                {canDownload ? (
                  <a className="rd-next rd-next--sm" href={`/api/files/${book.manuscriptFileId}?download=1`}>
                    <Icon name="download" size={14} /> Download
                  </a>
                ) : (
                  <span className="rd-lock"><Icon name="lock" size={13} /> Downloads off</span>
                )}
              </div>
              <object className="rd-pdf" data={`/api/files/${book.manuscriptFileId}`} type="application/pdf">
                <div className="rd-unsupported">
                  <Mascot size={58} mood="think" />
                  <h2>This device cannot show the PDF inline.</h2>
                  <p>Open the PDF in a new tab, or read it on a computer. You can also ask the author to paste chapters under Read inside BookVerse.</p>
                  <a className="rd-next" href={`/api/files/${book.manuscriptFileId}`} target="_blank" rel="noopener noreferrer">
                    Open the PDF
                  </a>
                </div>
              </object>
              {hasPasted && (
                <div className="rd-panel-foot">
                  <button type="button" className="rd-linkbtn" onClick={() => switchFile(false)}>Read the pasted chapters instead</button>
                </div>
              )}
            </div>
          ) : unsupportedMode ? (
            <div className="rd-panel rd-unsupported">
              <Mascot size={64} mood="think" />
              <h2>This file type cannot be shown as text.</h2>
              <p>
                {book.manuscriptName || "The uploaded file"} is in a format the in-app reader cannot open as text. The reader works with
                PDF, DOCX, EPUB, TXT and RTF. Ask the author to save it as DOCX or PDF, or to paste chapters under Read inside BookVerse.
              </p>
              {canDownload ? (
                <a className="rd-next" href={`/api/files/${book.manuscriptFileId}?download=1`}>
                  <Icon name="download" size={15} /> Download the file
                </a>
              ) : (
                <span className="rd-lock"><Icon name="lock" size={13} /> Downloads are off for this book.</span>
              )}
              {hasPasted && (
                <button type="button" className="rd-linkbtn" onClick={() => switchFile(false)}>
                  Read the book chapters instead
                </button>
              )}
            </div>
          ) : textFileMode && fileChapters === null ? (
            <div className="rd-panel rd-loading" aria-live="polite">
              <div className="rd-kicker">Opening your book...</div>
              <div className="rd-skel" style={{ width: "60%", height: 32 }} />
              <div className="rd-skel" style={{ width: "92%" }} />
              <div className="rd-skel" style={{ width: "100%" }} />
              <div className="rd-skel" style={{ width: "86%" }} />
              <div className="rd-skel" style={{ width: "94%" }} />
              <div className="rd-skel" style={{ width: "70%" }} />
            </div>
          ) : fileError ? (
            <div className="rd-panel rd-unsupported">
              <Mascot size={62} mood="think" />
              <h2>We could not open the book text.</h2>
              <p>{fileError}</p>
              {canDownload ? (
                <a className="rd-next" href={`/api/files/${book.manuscriptFileId}?download=1`}>
                  <Icon name="download" size={15} /> Download the file
                </a>
              ) : (
                <span className="rd-lock"><Icon name="lock" size={13} /> Downloads are off for this book. Ask the author to paste chapters.</span>
              )}
              {hasPasted && (
                <button type="button" className="rd-linkbtn" onClick={() => switchFile(false)}>
                  Read the book chapters instead
                </button>
              )}
            </div>
          ) : activeChapters.length === 0 || !current ? (
            <div className="rd-panel rd-unsupported">
              <Mascot size={62} mood="think" />
              <h2>Nothing to read here yet.</h2>
              <p>
                {access
                  ? "The author has not added chapters or a readable manuscript yet."
                  : "This book has no free sample yet. Open the book page to see it."}
              </p>
              <Link href={`/books/${book.slug}`} className="rd-next rd-next--sm">Back to the book page</Link>
            </div>
          ) : (
            <div className="rd-reading">
              <div className="rd-reading-head">
                <div className="rd-kicker">
                  {access ? (textFileMode ? "From the uploaded file · Read in BookVerse" : "Reading") : "Free sample"}
                </div>
                <h1 className="rd-chapter-title">{current.title}</h1>
                <p className="rd-meta">
                  {book.title} · {book.authorName}
                  {words > 0 ? ` · ${words.toLocaleString()} words` : ""}
                  {fullBook ? ` · ${mobileChapterLabel}` : ""}
                </p>
              </div>

              <article className="rd-text" style={{ fontSize }}>
                {paragraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </article>

              <div className="rd-end">
                {access ? (
                  <>
                    <div className="rd-end-row">
                      <button type="button" className="rd-next" onClick={nextChapter}>
                        {safeIndex < activeChapters.length - 1 ? "Next chapter" : "Mark as finished"} <Icon name="arrow" size={15} />
                      </button>
                      {safeIndex < activeChapters.length - 1 && (
                        <span className="rd-end-count">Chapter {safeIndex + 1} of {activeChapters.length}</span>
                      )}
                    </div>
                    {canDownload ? (
                      <a className="rd-download-link" href={`/api/files/${book.manuscriptFileId}?download=1`}>
                        <Icon name="download" size={14} /> Download the full book file
                      </a>
                    ) : (
                      <span className="rd-lock"><Icon name="lock" size={13} /> Read in BookVerse only. The author has not turned on downloads.</span>
                    )}
                  </>
                ) : (
                  <div className="rd-cta">
                    <Mascot size={56} mood="happy" />
                    <h2>The rest is waiting for you.</h2>
                    <p>This is the free sample. Get the book once and read the whole thing inside BookVerse, any time.</p>
                    <Link href={`/books/${book.slug}`} className="rd-next">
                      {book.isFree ? "Open this free book" : `Buy for ${localPrice(book.priceKobo, book.currency)}`} <Icon name="arrow" size={15} />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {chaptersOpen && fullBook && (
        <div className="rd-sheet" role="dialog" aria-modal="true" aria-label="Chapters" onClick={() => setChaptersOpen(false)}>
          <div className="rd-sheet-card" onClick={(event) => event.stopPropagation()}>
            <div className="rd-sheet-head">
              <b>Chapters</b>
              <button type="button" onClick={() => setChaptersOpen(false)} aria-label="Close chapters">
                <Icon name="close" size={16} />
              </button>
            </div>
            {hasPasted && canShowManuscript && (
              <div className="rd-switch rd-switch--sheet" role="group" aria-label="What to read">
                <button type="button" className={!showFile ? "on" : ""} onClick={() => switchFile(false)}>Book chapters</button>
                <button type="button" className={showFile ? "on" : ""} onClick={() => switchFile(true)}>Original file</button>
              </div>
            )}
            <div className="rd-sheet-list">
              {activeChapters.map((item, i) => (
                <button
                  key={`${item.title}-${i}`}
                  type="button"
                  className={`rd-chapter-btn ${i === safeIndex ? "on" : ""}`}
                  onClick={() => selectChapter(i)}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <em>{item.title}</em>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
