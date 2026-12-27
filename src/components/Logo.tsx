export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="brand-mark">
      <rect x="1.5" y="1.5" width="37" height="37" rx="11" fill="#3b2a1e" />
      <path d="M11 11.5h7.6c2.2 0 3.4 1 3.4 2.7v14.6c0-1.6-1.2-2.6-3.4-2.6H11Z" fill="#f6ead7" />
      <path d="M29 11.5h-7.6c-2.2 0-3.4 1-3.4 2.7v14.6c0-1.6 1.2-2.6 3.4-2.6H29Z" fill="#e8d2b4" />
      <path d="M20 14.2v14.6" stroke="#7b5b3f" strokeWidth="1.2" />
      <circle cx="26" cy="24" r="1.5" fill="#a9744f" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <a href={href} className="brand" aria-label="BookVerse home">
      <LogoMark />
      <span>
        Book<span style={{ fontStyle: "italic", color: "var(--clay)" }}>Verse</span>
      </span>
    </a>
  );
}
