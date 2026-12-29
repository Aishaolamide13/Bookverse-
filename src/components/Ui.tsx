import Link from "next/link";
import type { ReactNode } from "react";
import { Mascot, type Mood } from "./Mascot";
import { Icon } from "./Icon";

export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  const letters = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" />
      ) : (
        letters || "BV"
      )}
    </span>
  );
}

export function Stars({ rating, count }: { rating: number; count?: number }) {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <span className="row" style={{ gap: 6 }} aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      <span className="rating" aria-hidden="true">
        {"★".repeat(Math.floor(rounded))}
        {rounded % 1 ? "⯪" : ""}
        {"☆".repeat(5 - Math.ceil(rounded))}
      </span>
      {typeof count === "number" && <span className="tiny muted">({count})</span>}
    </span>
  );
}

export function EmptyState({
  title,
  body,
  action,
  mood = "idle",
}: {
  title: string;
  body: string;
  action?: ReactNode;
  mood?: Mood;
}) {
  return (
    <div className="empty">
      <div className="row" style={{ justifyContent: "center", marginBottom: 10 }}>
        <Mascot size={64} mood={mood} />
      </div>
      <h3>{title}</h3>
      <p className="muted" style={{ maxWidth: 440, margin: "0 auto 18px" }}>
        {body}
      </p>
      {action}
    </div>
  );
}

export function Pagination({
  page,
  pages,
  basePath,
  params = {},
}: {
  page: number;
  pages: number;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
    if (p > 1) search.set("page", String(p));
    const q = search.toString();
    return q ? `${basePath}?${q}` : basePath;
  };
  return (
    <nav className="row" style={{ justifyContent: "center", gap: 8, marginTop: 30 }} aria-label="Pagination">
      {page > 1 ? (
        <Link className="btn btn-ghost btn-sm" href={href(page - 1)}>
          <Icon name="chevron" size={14} style={{ transform: "rotate(180deg)" }} /> Previous
        </Link>
      ) : (
        <span className="btn btn-ghost btn-sm" style={{ opacity: 0.4 }}>
          <Icon name="chevron" size={14} style={{ transform: "rotate(180deg)" }} /> Previous
        </span>
      )}
      <span className="small muted" style={{ padding: "0 10px" }}>
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link className="btn btn-ghost btn-sm" href={href(page + 1)}>
          Next <Icon name="chevron" size={14} />
        </Link>
      ) : (
        <span className="btn btn-ghost btn-sm" style={{ opacity: 0.4 }}>
          Next <Icon name="chevron" size={14} />
        </span>
      )}
    </nav>
  );
}

export function Skeleton({ h = 16, w = "100%", style }: { h?: number; w?: string | number; style?: React.CSSProperties }) {
  return <div className="skeleton" style={{ height: h, width: w, ...style }} />;
}

export function Notice({
  children,
  kind = "info",
  icon,
}: {
  children: ReactNode;
  kind?: "info" | "good" | "bad";
  icon?: ReactNode;
}) {
  return (
    <div className={`notice ${kind === "bad" ? "notice-bad" : kind === "good" ? "notice-good" : ""}`}>
      {icon ?? <Icon name={kind === "good" ? "check" : kind === "bad" ? "shield" : "sparkles"} size={17} style={{ flex: "none", marginTop: 1 }} />}
      <div>{children}</div>
    </div>
  );
}

export function SectionHead({
  eyebrow,
  title,
  body,
  action,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="spread wrap" style={{ alignItems: "flex-end", marginBottom: 26 }}>
      <div style={{ maxWidth: 620, minWidth: 0 }}>
        {eyebrow && <div className="eyebrow" style={{ marginBottom: 10 }}>{eyebrow}</div>}
        <h2 style={{ fontSize: "clamp(28px, 3.4vw, 40px)" }}>{title}</h2>
        {body && <p className="muted" style={{ marginTop: 10, fontSize: 15.5 }}>{body}</p>}
      </div>
      {action}
    </div>
  );
}
