import type { Picture } from "@/lib/art";

/** Torn paper edge. Set `fill` to the paper colour that sits under the section. */
export function Torn({ fill }: { fill?: string }) {
  return <div className="ah-torn" style={fill ? ({ ["--torn-fill" as string]: fill } as React.CSSProperties) : undefined} aria-hidden="true" />;
}

/** A horizontal strip of different pictures. Swipe sideways on a phone. */
export function PictureScroll({
  pictures,
  id,
  title,
  tone = "paper",
  hint = "Swipe for more",
}: {
  pictures: Picture[];
  id?: string;
  title?: string;
  tone?: "paper" | "ink";
  hint?: string;
}) {
  if (pictures.length === 0) return null;
  return (
    <section className={`ah-scroll-band${tone === "ink" ? " ah-scroll-band--ink" : ""}`} aria-label={title || "Picture scroll"}>
      {(title || hint) && (
        <div className="ah-scroll-head">
          {title ? <h2 className="ah-h2" style={{ margin: 0 }}>{title}</h2> : <span />}
          <span className="ah-scroll-hint">
            {hint}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>
      )}
      <div className="ah-scroll" id={id} tabIndex={0} role="group" aria-label={title || "Pictures"}>
        {pictures.map((p) => (
          <figure key={p.src} className={`ah-shot${p.wide ? " ah-shot--wide" : ""}`}>
            <div className="ah-shot-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.alt} loading="lazy" decoding="async" />
            </div>
            <figcaption>
              {p.label && <b>{p.label}</b>}
              <span>{p.caption}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
