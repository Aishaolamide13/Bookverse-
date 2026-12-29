"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Mascot } from "@/components/Mascot";
import { localPrice, type CurrencyCode } from "@/lib/currency";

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
  samples: { title: string; content: string }[];
};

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
  const [chapter, setChapter] = useState(Math.min(initialChapter, Math.max(0, book.samples.length - 1)));
  const [fontSize, setFontSize] = useState(19);
  const [percent, setPercent] = useState(initialPercent);
  const [tab, setTab] = useState<"sample" | "manuscript">("sample");
  const [saved, setSaved] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastSent = useRef(0);
  const sample = book.samples[chapter];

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
          setTimeout(() => setSaved(""), 2200);
        }
      } catch {
        // Progress is a comfort, not a blocker.
      }
    },
    [book.id, signedIn],
  );

  useEffect(() => {
    if (tab !== "sample" || !sample) return;
    const base = Math.round((chapter / book.samples.length) * 100);
    saveProgress(base, chapter);
  }, [chapter, saveProgress, sample, tab, book.samples.length]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const target = chapter;
    el.scrollTo({ top: 0, behavior: "smooth" });
    void target;
  }, [chapter]);

  const paragraphs = useMemo(() => (sample?.content ?? "").split(/\n{2,}/).filter(Boolean), [sample]);
  const words = useMemo(() => (sample?.content ?? "").split(/\s+/).filter(Boolean).length, [sample]);

  function nextChapter() {
    if (chapter < book.samples.length - 1) {
      setChapter(chapter + 1);
      saveProgress(Math.round(((chapter + 1) / book.samples.length) * 100), chapter + 1);
    } else {
      saveProgress(access ? 100 : Math.max(percent, Math.round(((chapter + 1) / book.samples.length) * 100)), chapter);
      if (access) setSaved("Finished. Progress saved.");
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f3e8d8" }}>
      <header className="site-header" style={{ background: "rgba(247,240,229,0.92)" }}>
        <div className="inner page-wide">
          <Link href={`/books/${book.slug}`} className="row small" style={{ gap: 7, fontWeight: 600 }}>
            <Icon name="arrow" size={15} style={{ transform: "rotate(180deg)" }} /> Book page
          </Link>
          <div className="tiny muted hide-mobile" style={{ textAlign: "center" }}>
            <div className="serif" style={{ fontSize: 16, color: "var(--ink)" }}>{book.title}</div>
            <div>{book.authorName}</div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button className="icon-btn" aria-label="Smaller text" onClick={() => setFontSize((s) => Math.max(15, s - 1))}>A−</button>
            <button className="icon-btn" aria-label="Larger text" onClick={() => setFontSize((s) => Math.min(26, s + 1))}>A+</button>
            {book.manuscriptFileId && (
              <a className="icon-btn" href={`/api/files/${book.manuscriptFileId}`} aria-label="Download manuscript">
                <Icon name="download" size={16} />
              </a>
            )}
          </div>
        </div>
      </header>

      <div className="page" style={{ padding: "24px 0 70px" }}>
        <div className="grid" style={{ gridTemplateColumns: "250px minmax(0,1fr)", gap: 26, alignItems: "start" }}>
          <aside className="stack hide-mobile" style={{ gap: 14, position: "sticky", top: 94 }}>
            <div className="card card-pad">
              <div className="eyebrow" style={{ marginBottom: 8 }}>Your progress</div>
              <div className="meter"><span style={{ width: `${Math.max(percent, access && book.samples.length === 0 ? 100 : 0)}%` }} /></div>
              <div className="spread tiny muted" style={{ marginTop: 6 }}>
                <span>{percent}% read</span>
                <span>{saved || (signedIn ? "Saves automatically" : "Sign in to save")}</span>
              </div>
            </div>

            {book.samples.length > 0 && (
              <div className="card card-pad">
                <div className="eyebrow" style={{ marginBottom: 10 }}>Chapters</div>
                <div className="stack" style={{ gap: 4 }}>
                  {book.samples.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => { setTab("sample"); setChapter(i); }}
                      className={`rail-link ${chapter === i && tab === "sample" ? "active" : ""}`}
                      style={{ border: 0, textAlign: "left", width: "100%", fontSize: 13 }}
                    >
                      <span style={{ width: 18, opacity: 0.7 }}>{String(i + 1).padStart(2, "0")}</span> {s.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {book.manuscriptFileId && (
              <button className={`rail-link ${tab === "manuscript" ? "active" : ""}`} style={{ border: 0, textAlign: "left" }} onClick={() => setTab("manuscript")}>
                <Icon name="book" /> Full manuscript
              </button>
            )}

            {access ? (
              <div className="soft" style={{ padding: 14 }}>
                <div className="tiny" style={{ fontWeight: 700, marginBottom: 4 }}>Full access</div>
                <p className="tiny muted">Download the manuscript for offline reading. Your access never expires.</p>
              </div>
            ) : (
              <div className="card card-pad" style={{ textAlign: "center" }}>
                <Mascot size={54} mood="wave" />
                <div className="serif" style={{ fontSize: 19, marginTop: 6 }}>Enjoying the sample?</div>
                <p className="tiny muted" style={{ margin: "5px 0 10px" }}>Unlock the full manuscript and keep your place.</p>
                <Link href={`/books/${book.slug}`} className="btn btn-sm btn-block">
                  {book.isFree ? "Get this free book" : `Buy for ${localPrice(book.priceKobo, book.currency)}`}
                </Link>
              </div>
            )}
          </aside>

          <div className="card" style={{ overflow: "hidden" }}>
            {tab === "manuscript" && book.manuscriptFileId ? (
              <div style={{ padding: 18 }}>
                <div className="spread" style={{ marginBottom: 12 }}>
                  <div>
                    <div className="eyebrow">Full manuscript</div>
                    <div style={{ fontWeight: 600 }}>{book.manuscriptName || "Manuscript"}</div>
                  </div>
                  <a href={`/api/files/${book.manuscriptFileId}`} className="btn btn-sm btn-ghost"><Icon name="download" size={14} /> Download</a>
                </div>
                {book.manuscriptFileId && (
                  <object data={`/api/files/${book.manuscriptFileId}`} type="application/pdf" style={{ width: "100%", height: "70vh", borderRadius: 12, border: "1px solid var(--line)" }}>
                    <p className="small muted">
                      Your browser cannot show the PDF here. Use the download button to read it in your PDF app.
                    </p>
                  </object>
                )}
              </div>
            ) : (
              <div ref={scrollRef}>
                <div style={{ background: "linear-gradient(180deg,#f9f1e4,#fffbf4)", padding: "44px 48px 26px", borderBottom: "1px solid var(--line)" }}>
                  <div className="eyebrow" style={{ marginBottom: 10 }}>{access ? "Reading" : "Free sample"}</div>
                  <h1 style={{ fontSize: 36 }}>{sample?.title || "Sample"}</h1>
                  <p className="small muted" style={{ marginTop: 6 }}>{book.title} · {book.authorName} · {words > 0 ? `${words.toLocaleString()} words` : ""}</p>
                </div>
                <article style={{ padding: "36px 48px 90px", maxWidth: 760, margin: "0 auto" }}>
                  {paragraphs.length === 0 ? (
                    <div className="empty">
                      <Mascot size={60} mood="think" />
                      <h3 style={{ marginTop: 10 }}>Nothing in this chapter yet.</h3>
                      <p className="muted small">Choose another chapter, or open the full manuscript.</p>
                    </div>
                  ) : (
                    paragraphs.map((para, i) => (
                      <p key={i} style={{ fontFamily: "var(--font-display)", fontSize, lineHeight: 1.85, color: "#3b2d21", marginBottom: "1.1em", fontWeight: 300 }}>
                        {para}
                      </p>
                    ))
                  )}

                  <hr className="hr" style={{ margin: "34px 0 24px" }} />
                  {access ? (
                    <div className="spread wrap">
                      <button className="btn btn-sm" onClick={nextChapter} disabled={chapter >= book.samples.length - 1}>
                        Mark & continue <Icon name="arrow" size={14} />
                      </button>
                      <a href={book.manuscriptFileId ? `/api/files/${book.manuscriptFileId}` : "#"} className="small" style={{ color: "var(--clay)", fontWeight: 600 }}>
                        Download full manuscript
                      </a>
                    </div>
                  ) : (
                    <div className="card card-pad" style={{ background: "#f9f0e0", textAlign: "center" }}>
                      <Mascot size={52} mood="happy" />
                      <div className="serif" style={{ fontSize: 22, marginTop: 4 }}>The rest is waiting for you.</div>
                      <p className="small muted" style={{ maxWidth: 420, margin: "6px auto 14px" }}>
                        This is the free sample. Buy the book once and read the whole manuscript, any time.
                      </p>
                      <Link href={`/books/${book.slug}`} className="btn">
                        {book.isFree ? "Open this free book" : `Buy for ${localPrice(book.priceKobo, book.currency)}`} <Icon name="arrow" size={15} />
                      </Link>
                    </div>
                  )}
                </article>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
