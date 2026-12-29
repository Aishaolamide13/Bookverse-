"use client";

export type Mood = "idle" | "happy" | "think" | "wave" | "sleep";

const LABELS: Record<Mood, string> = {
  idle: "Mimo, the BookVerse reading companion",
  happy: "Mimo is delighted",
  think: "Mimo is thinking",
  wave: "Mimo waves hello",
  sleep: "Mimo is resting",
};

/**
 * Mimo — a small, book-loving guide for BookVerse.
 * Pure SVG so it stays sharp, loads instantly and moves without an image request.
 */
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
  const cls = `mimo mimo-${mood} ${className}`;
  const eyesClosed = mood === "happy" || mood === "sleep";
  return (
    <svg
      className={cls}
      width={size}
      height={size}
      viewBox="0 0 160 172"
      role="img"
      aria-label={title || LABELS[mood]}
    >
      <title>{title || LABELS[mood]}</title>

      <ellipse cx="80" cy="158" rx="38" ry="7" fill="#4b3426" opacity="0.13" className="mimo-shadow" />

      <g className="mimo-float">
        {/* hair back + buns */}
        <circle cx="48" cy="45" r="15" fill="#5a3a26" />
        <circle cx="112" cy="45" r="15" fill="#5a3a26" />
        <path d="M42 70c0-26 17-42 38-42s38 16 38 42c0 13-6 22-14 27H56c-8-5-14-14-14-27Z" fill="#5a3a26" />

        {/* legs and shoes */}
        <path d="M67 130v18" stroke="#e8b98d" strokeWidth="8" strokeLinecap="round" />
        <path d="M93 130v18" stroke="#e8b98d" strokeWidth="8" strokeLinecap="round" />
        <path d="M60 150c3-4 9-4 14-2v6H60c-3 0-4-3 0-4Z" fill="#4b3426" />
        <path d="M100 150c-3-4-9-4-14-2v6h14c3 0 4-3 0-4Z" fill="#4b3426" />

        {/* cardigan / body */}
        <path d="M55 101c0-12 10-21 25-21s25 9 25 21l4 30c1 8-5 12-13 12H64c-8 0-14-4-13-12Z" fill="#b98356" />
        <path d="M80 82v58" stroke="#8a5e3b" strokeWidth="2" opacity="0.55" />
        <circle cx="80" cy="102" r="2.6" fill="#f8e7cd" />
        <circle cx="80" cy="116" r="2.6" fill="#f8e7cd" />

        {/* head + ears */}
        <circle cx="44" cy="76" r="7" fill="#efc399" />
        <circle cx="116" cy="76" r="7" fill="#efc399" />
        <circle cx="80" cy="70" r="34" fill="#f6d3ab" />

        {/* fringe */}
        <path d="M47 65c2-22 18-34 34-34 20 0 32 13 32 31-10-3-16-9-21-16-7 10-22 19-45 19Z" fill="#5a3a26" />

        {/* glasses */}
        <g className="mimo-glasses" fill="none" stroke="#6b4a32" strokeWidth="3">
          <circle cx="68" cy="72" r="12" fill="rgba(255,251,244,0.38)" />
          <circle cx="92" cy="72" r="12" fill="rgba(255,251,244,0.38)" />
          <path d="M80 70c2-2 4-2 6 0" />
          <path d="M56 70l-8-3" strokeLinecap="round" />
          <path d="M104 70l8-3" strokeLinecap="round" />
          <path d="M63 65l-3 4" strokeWidth="1.6" opacity="0.7" />
        </g>

        {/* eyes */}
        {eyesClosed ? (
          <g className="mimo-eyes" fill="none" stroke="#3f2b1e" strokeWidth="2.4" strokeLinecap="round">
            {mood === "sleep" ? (
              <>
                <path d="M62 72h11" />
                <path d="M86 72h11" />
              </>
            ) : (
              <>
                <path d="M62 74c3-4 7-4 10 0" />
                <path d="M87 74c3-4 7-4 10 0" />
              </>
            )}
          </g>
        ) : (
          <g className="mimo-eyes" fill="#3f2b1e">
            <ellipse cx="68" cy="72" rx="2.6" ry="3.6" />
            <ellipse cx="92" cy="72" rx="2.6" ry="3.6" />
            <circle cx="69" cy="71" r="0.9" fill="#fff" />
            <circle cx="93" cy="71" r="0.9" fill="#fff" />
          </g>
        )}

        {/* blush + mouth */}
        <ellipse cx="56" cy="85" rx="5.5" ry="3" fill="#dd9a80" opacity="0.55" />
        <ellipse cx="104" cy="85" rx="5.5" ry="3" fill="#dd9a80" opacity="0.55" />
        {mood === "sleep" ? (
          <ellipse cx="80" cy="88" rx="3" ry="2.4" fill="#8a5a45" opacity="0.8" />
        ) : (
          <path d="M74 87c3.6 4.4 8.4 4.4 12 0" stroke="#8a5a45" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        )}

        {/* open book */}
        <g className="mimo-book">
          <path d="M48 116c10-5 21-6 32-2 11-4 22-3 32 2v27c-10-4-21-5-32-1-11-4-22-3-32 1Z" fill="#fbf2e3" stroke="#6b4a32" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M80 114v28" stroke="#6b4a32" strokeWidth="2" />
          <path d="M55 123c7-2 14-2 20 1M55 129c7-2 14-2 20 1M85 124c7-3 14-3 20-1M85 130c7-3 14-3 20-1" stroke="#c8a97f" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M80 110v-9l4 3 4-3v9" fill="#a9744f" />
        </g>

        {/* arms */}
        <path className="mimo-arm mimo-arm-left" d="M57 105c-8 4-12 12-10 20" stroke="#4b3426" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path className="mimo-arm mimo-arm-right" d={mood === "wave" ? "M103 104c10-3 13-11 12-20" : "M103 106c8 4 11 11 9 18"} stroke="#4b3426" strokeWidth="3" fill="none" strokeLinecap="round" />
        {mood === "wave" && <circle cx="114" cy="78" r="5.5" fill="#f6d3ab" stroke="#4b3426" strokeWidth="2.2" />}

        {/* tiny stars around */}
        <g className="mimo-sparkles" fill="#c89b62">
          <path d="M27 28l1.6 4.8 4.8 1.6-4.8 1.6L27 41l-1.6-4.9-4.8-1.6 4.8-1.6Z" />
          <path d="M130 22l1.2 3.6 3.6 1.2-3.6 1.2-1.2 3.6-1.2-3.6-3.6-1.2 3.6-1.2Z" opacity="0.8" />
          <circle cx="137" cy="55" r="2.2" opacity="0.7" />
          <circle cx="23" cy="95" r="1.8" opacity="0.6" />
        </g>

        {/* mood extras */}
        {mood === "happy" && (
          <g className="mimo-hearts" fill="#c07a63">
            <path d="M126 92c-3-4-9-1-7 4 1.6 3.4 7 6 7 6s5.4-2.6 7-6c2-5-4-8-7-4Z" opacity="0.75" />
          </g>
        )}
        {mood === "think" && (
          <g className="mimo-think" fill="#c89b62">
            <circle cx="126" cy="44" r="3.4" />
            <circle cx="136" cy="34" r="2.2" />
            <circle cx="144" cy="25" r="1.4" />
          </g>
        )}
        {mood === "sleep" && (
          <g className="mimo-zzz" fill="#8a7866" fontFamily="Georgia, serif" fontSize="15" fontWeight="700">
            <text x="120" y="34">z</text>
            <text x="130" y="22" fontSize="12">z</text>
            <text x="138" y="13" fontSize="9">z</text>
          </g>
        )}
      </g>
    </svg>
  );
}
