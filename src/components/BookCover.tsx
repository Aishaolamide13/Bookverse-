import { coverGradient } from "@/lib/format";

export type CoverBook = {
  title: string;
  author_name?: string;
  cover_file_id?: string | null;
  id?: string;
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
  const titleSize = Math.max(8, Math.round(width * 0.13));
  const authorSize = Math.max(6, Math.round(width * 0.072));
  return (
    <div className={`book-cover ${className}`} style={{ width }}>
      {book.cover_file_id ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/files/${book.cover_file_id}`} alt={`Cover of ${book.title}`} loading="lazy" />
      ) : (
        <div className="cover-art" style={{ background: coverGradient(book.id || book.title) }}>
          <div>
            {width >= 70 && (
              <div style={{ fontSize: 8, letterSpacing: "0.2em", opacity: 0.8, textTransform: "uppercase", marginBottom: 8 }}>
                BookVerse
              </div>
            )}
            <div className="cover-title" style={{ fontSize: titleSize }}>{book.title}</div>
            <div className="cover-rule" />
          </div>
          <div className="cover-author" style={{ fontSize: authorSize }}>{book.author_name || "Author"}</div>
        </div>
      )}
    </div>
  );
}
