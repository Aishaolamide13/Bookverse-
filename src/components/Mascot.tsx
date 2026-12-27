"use client";

export type Mood = "idle" | "happy" | "think" | "wave" | "sleep";

const LABELS: Record<Mood, string> = {
  idle: "Momo, the BookVerse reading companion",
  happy: "Momo is delighted",
  think: "Momo is thinking",
  wave: "Momo waves hello",
  sleep: "Momo is resting",
};

export function Mascot({
  size = 72,
  mood = "idle",
  className = "",
  title,
}: {
  size?: number;
  mood?: Mood;
  className?: string;
  title?: string;
}) {
  const cls = `momo momo-${mood} ${mood === "wave" ? "momo-wave" : ""} ${className}`;
  return (
    <svg
      className={cls}
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label={title || LABELS[mood]}
    >
      <title>{title || LABELS[mood]}</title>
      {/* book pages behind */}
      <path d="M14 66c0-4 2-7 6-7h8v20h-8c-4 0-6-3-6-7Z" fill="#f1e2cb" stroke="#6b4e36" strokeWidth="2" />
      <path d="M82 66c0-4-2-7-6-7h-8v20h8c4 0 6-3 6-7Z" fill="#f1e2cb" stroke="#6b4e36" strokeWidth="2" />
      {/* body = book cover */}
      <rect x="22" y="20" width="52" height="58" rx="16" fill="#b98356" stroke="#4b3426" strokeWidth="2.6" />
      <path d="M32 20v58" stroke="#4b3426" strokeWidth="2" opacity="0.5" />
      <rect x="38" y="30" width="30" height="38" rx="11" fill="#fbf2e3" stroke="#4b3426" strokeWidth="2" />
      {/* face */}
      <g className="momo-eyes" fill="#4b3426">
        <ellipse cx="48" cy="46" rx="2.6" ry="3.6" />
        <ellipse cx="59" cy="46" rx="2.6" ry="3.6" />
      </g>
      {mood === "sleep" ? (
        <path d="M51 54h5" stroke="#4b3426" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M51 54c1.8 2.2 4.2 2.2 6 0" stroke="#4b3426" strokeWidth="2" strokeLinecap="round" fill="none" />
      )}
      <ellipse cx="42" cy="52" rx="3.2" ry="1.8" fill="#d99a83" opacity="0.55" />
      <ellipse cx="65" cy="52" rx="3.2" ry="1.8" fill="#d99a83" opacity="0.55" />
      {/* arms */}
      <path className="momo-arm" d="M74 62c6 1 9 4 10 9" stroke="#4b3426" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M22 62c-5 1-7 4-8 8" stroke="#4b3426" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {/* bookmark ribbon */}
      <path d="M62 20v9l4-3 4 3v-9" fill="#8a5e3b" opacity="0.9" />
      {mood === "happy" && (
        <g fill="#c89b62">
          <path d="M18 22l1.4 4.2L23.6 28l-4.2 1.4L18 33.6l-1.4-4.2L12.4 28l4.2-1.8Z" />
          <path d="M80 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" />
        </g>
      )}
      {mood === "think" && (
        <g fill="#c89b62">
          <circle cx="80" cy="30" r="2.6" />
          <circle cx="86" cy="24" r="1.8" />
          <circle cx="90" cy="19" r="1.2" />
        </g>
      )}
    </svg>
  );
}
