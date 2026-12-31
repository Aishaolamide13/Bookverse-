export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="brand-mark">
      <rect x="1" y="1" width="38" height="38" rx="6" fill="#4B3028" />
      <rect x="2.2" y="2.2" width="35.6" height="35.6" rx="5" fill="none" stroke="#C69A61" strokeOpacity="0.55" />
      <path d="M11 11.5h7.6c2.2 0 3.4 1 3.4 2.7v14.6c0-1.6-1.2-2.6-3.4-2.6H11Z" fill="#F6F0E7" />
      <path d="M29 11.5h-7.6c-2.2 0-3.4 1-3.4 2.7v14.6c0-1.6 1.2-2.6 3.4-2.6H29Z" fill="#DCC8B4" />
      <path d="M20 14.2v14.6" stroke="#C69A61" strokeWidth="1" />
      <circle cx="26.4" cy="23.6" r="1.4" fill="#782E39" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <a href={href} className="brand" aria-label="BookVerse home">
      <LogoMark />
      <span>
        Book<span style={{ fontStyle: "italic", color: "var(--burgundy)" }}>Verse</span>
      </span>
    </a>
  );
}
