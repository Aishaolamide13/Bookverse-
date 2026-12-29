import { coverGradient } from "@/lib/format";

export type CoverBook = {
  title: string;
  author_name?: string;
  cover_file_id?: string | null;
  id?: string;
  genre?: string;
};

export function BookCover({
  book,
  className = "",
  size = "md",
}: {
  book: CoverBook;
  className?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const width = { xs: 46, sm: 92, md: 150, lg: 220 }[size];
  const rawTitle = width * 0.165;
  const lengthScale = book.title.length > 26 ? 0.65 : book.title.length > 18 ? 0.8 : 1;
  const titleSize = Math.max(9, Math.round(rawTitle * lengthScale));
  const authorSize = Math.max(6, Math.round(width * 0.066));
  return (
    <div className={`book-cover ${className}`} style={{ width }}>
      {book.cover_file_id ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/files/${book.cover_file_id}`} alt={`Cover of ${book.title}`} loading="lazy" />
      ) : (
        <div className="cover-art" style={{ background: coverGradient(book.id || book.title) }}>
          <span className="cover-spine" aria-hidden="true" />
          <span className="cover-frame" aria-hidden="true" />
          <span className="cover-grain" aria-hidden="true" />
          {width >= 70 && (
            <div className="cover-top">
              <span>{book.genre || "A BookVerse edition"}</span>
              <span className="cover-mark">✦</span>
            </div>
          )}
          <div className="cover-center">
            <div className="cover-ornament" aria-hidden="true">
              <svg viewBox="0 0 44 24" width={Math.max(18, width * 0.2)} height={Math.max(10, width * 0.11)} fill="none" stroke="currentColor" strokeWidth="1.1">
                <path d="M2 5c6-2 12-1 20 3 8-4 14-5 20-3v15c-6-2-12-1-20 3-8-4-14-5-20-3Z" opacity="0.9" />
                <path d="M22 8v15" opacity="0.65" />
                <path d="M8 9c4-1 8 0 11 2M8 13c4-1 8 0 11 2M25 11c3-2 7-3 11-2M25 15c3-2 7-3 11-2" opacity="0.55" />
              </svg>
            </div>
            <div className="cover-title" style={{ fontSize: titleSize }}>{book.title}</div>
            <div className="cover-rule" />
          </div>
          <div className="cover-bottom">
            <div className="cover-author" style={{ fontSize: authorSize }}>{book.author_name || "Author"}</div>
            {width >= 70 && <div className="cover-press" style={{ fontSize: Math.max(5, Math.round(width * 0.038)) }}>BOOKVERSE</div>}
          </div>
        </div>
      )}
    </div>
  );
}
