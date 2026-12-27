export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export function readingTime(words: number): string {
  const mins = Math.max(1, Math.round(words / 220));
  return `${mins} min read`;
}

export function excerpt(text: string, length = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > length ? `${clean.slice(0, length).trimEnd()}…` : clean;
}

export function stars(rating: number): string {
  const full = Math.round(rating);
  return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
}

// A stable warm gradient for procedural covers.
export function coverGradient(key: string): string {
  const palettes = [
    ["#7B4B32", "#C59B6D", "#F4E5CF"],
    ["#2F3B33", "#7C8B6F", "#EDE3D0"],
    ["#4A3242", "#A9744F", "#F4E6D6"],
    ["#3B4A5A", "#8A9AA8", "#EFE8DA"],
    ["#6E3B2A", "#C08A5A", "#F5E9D8"],
    ["#5C4426", "#B08A52", "#F7EDD9"],
  ];
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  const p = palettes[h % palettes.length];
  return `linear-gradient(150deg, ${p[0]} 0%, ${p[1]} 58%, ${p[2]} 100%)`;
}
