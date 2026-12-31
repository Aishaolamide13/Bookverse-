export type Theme = {
  id: string;
  name: string;
  mode: "light" | "dark";
  swatch: [string, string, string];
};

/** Twelve colour themes. The colour values live in globals.css under html[data-theme="<id>"]. */
export const THEMES: Theme[] = [
  { id: "cream", name: "Cream & Espresso", mode: "light", swatch: ["#f6f0e7", "#782e39", "#c69a61"] },
  { id: "forest", name: "Forest & Gold", mode: "light", swatch: ["#edf2ec", "#2f5d50", "#b8894b"] },
  { id: "rose", name: "Rose Quartz", mode: "light", swatch: ["#f9eef0", "#a23e5b", "#c58a6a"] },
  { id: "lavender", name: "Lavender Ink", mode: "light", swatch: ["#f2effa", "#6b4ea3", "#a98bd1"] },
  { id: "ocean", name: "Ocean Slate", mode: "light", swatch: ["#eaf1f5", "#2f6d86", "#b98b57"] },
  { id: "terracotta", name: "Terracotta Sun", mode: "light", swatch: ["#fbeee2", "#b4532a", "#d9a05b"] },
  { id: "sage", name: "Sage Library", mode: "light", swatch: ["#eef0e4", "#5c6b3f", "#b59a5b"] },
  { id: "sand", name: "Sand & Teal", mode: "light", swatch: ["#f4ecd9", "#1f7a74", "#c39a55"] },
  { id: "plum", name: "Plum & Copper", mode: "light", swatch: ["#f4ecf0", "#7c2f5c", "#c98a5a"] },
  { id: "ink", name: "Ink & Paper", mode: "light", swatch: ["#f1f0ec", "#3b3b3b", "#9b8055"] },
  { id: "midnight", name: "Midnight Burgundy", mode: "dark", swatch: ["#171315", "#c96a78", "#d9b36a"] },
  { id: "night", name: "Midnight Gold", mode: "dark", swatch: ["#11161d", "#d9b36a", "#8ba7c7"] },
];

export const DEFAULT_THEME = "cream";

export type FontPair = {
  id: string;
  name: string;
  note: string;
};

/** Font pairs. The CSS variables live in globals.css under html[data-font="<id>"]. */
export const FONT_PAIRS: FontPair[] = [
  { id: "classic", name: "Fraunces & Inter", note: "Warm and literary (default)" },
  { id: "literary", name: "Playfair & Source Sans", note: "Classic magazine feel" },
  { id: "modern", name: "Lora & DM Sans", note: "Calm and readable" },
  { id: "elegant", name: "Cormorant & Nunito", note: "Light, fine and graceful" },
  { id: "editorial", name: "Merriweather & Work Sans", note: "Strong and newspaper-like" },
];

export const DEFAULT_FONT = "classic";

export const THEME_IDS = THEMES.map((t) => t.id);
export const FONT_IDS = FONT_PAIRS.map((f) => f.id);

export function isThemeId(value: unknown): value is string {
  return typeof value === "string" && THEME_IDS.includes(value);
}

export function isFontId(value: unknown): value is string {
  return typeof value === "string" && FONT_IDS.includes(value);
}

export const THEME_STORAGE_KEY = "bv-theme";
export const FONT_STORAGE_KEY = "bv-font";

/** Runs before first paint to apply saved appearance without a flash. */
export const APPEARANCE_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}")||"${DEFAULT_THEME}";var f=localStorage.getItem("${FONT_STORAGE_KEY}")||"${DEFAULT_FONT}";var ids=${JSON.stringify(
  THEMES.map((x) => ({ id: x.id, mode: x.mode })),
)};var fontIds=${JSON.stringify(FONT_PAIRS.map((x) => x.id))};var info=ids.filter(function(x){return x.id===t})[0];if(!info){t="${DEFAULT_THEME}";info=ids[0];}if(fontIds.indexOf(f)<0){f="${DEFAULT_FONT}";}var h=document.documentElement;h.setAttribute("data-theme",t);h.setAttribute("data-dark",info.mode==="dark"?"true":"false");h.setAttribute("data-font",f);}catch(e){}})();`;
