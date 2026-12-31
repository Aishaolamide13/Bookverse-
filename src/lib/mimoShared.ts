/**
 * Mimo shared definitions. Safe for both server and browser code.
 * No database or secret access lives here.
 */

export const MIMO_STATES = [
  { id: "welcome", file: "mimo-welcome", label: "Welcome", trigger: "Login and onboarding" },
  { id: "reading", file: "mimo-reading", label: "Reading", trigger: "Library and book discovery" },
  { id: "writing", file: "mimo-writing", label: "Writing", trigger: "Author studio" },
  { id: "celebration", file: "mimo-celebration", label: "Celebration", trigger: "Successful publication or sale" },
  { id: "thinking", file: "mimo-thinking", label: "Thinking", trigger: "AI processing" },
  { id: "explaining", file: "mimo-explaining", label: "Explaining", trigger: "Tutorials and guidance" },
  { id: "idle", file: "mimo-idle", label: "Idle", trigger: "Default assistant state" },
  { id: "error", file: "mimo-error", label: "Error", trigger: "Failed actions" },
] as const;

export type MimoState = (typeof MIMO_STATES)[number]["id"];
export const MIMO_STATE_IDS: MimoState[] = MIMO_STATES.map((s) => s.id);
export const isMimoState = (value: unknown): value is MimoState =>
  typeof value === "string" && (MIMO_STATE_IDS as string[]).includes(value);

export type MimoAsset = {
  /** Image shown while no video is available, or as the video poster. */
  image: string;
  /** PNG fallback if the main image cannot load. */
  imagePng: string;
  video: string | null;
  imageCustom: boolean;
  videoCustom: boolean;
};

export type MimoAssets = Record<MimoState, MimoAsset>;

export type MimoOnboardingStep = { title: string; text: string };
export type MimoSettings = {
  voiceDefault: boolean;
  greetingBubble: boolean;
  bubbleSeconds: number;
  showPublicPages: boolean;
};
export type MimoGreetings = Record<string, string[]>;
export type MimoContextual = Record<string, string[]>;

export type MimoConfig = {
  enabled: boolean;
  assets: MimoAssets;
  greetings: MimoGreetings;
  contextual: MimoContextual;
  onboarding: MimoOnboardingStep[];
  settings: MimoSettings;
  /** True when a real AI provider key is set on the server. */
  configured: boolean;
  providerName: string;
};

export function defaultMimoAssets(): MimoAssets {
  const out = {} as MimoAssets;
  for (const state of MIMO_STATES) {
    out[state.id] = {
      image: `/mimo/${state.file}.webp`,
      imagePng: `/mimo/${state.file}.png`,
      video: null,
      imageCustom: false,
      videoCustom: false,
    };
  }
  return out;
}

export const DEFAULT_GREETINGS: MimoGreetings = {
  morning: ["Good morning, {firstName}! What are we working on today?"],
  afternoon: ["Good afternoon, {firstName}! Need a little inspiration?"],
  evening: ["Good evening, {firstName}! Ready for another chapter?"],
  generic: [
    "Hi, {firstName}! I'm Mimo, your BookVerse assistant. Ready to create something wonderful?",
    "Welcome back, {firstName}! Your stories missed you.",
  ],
  noName: [
    "Hi! I'm Mimo, your BookVerse assistant. Ready to create something wonderful?",
    "Welcome to BookVerse! I'm Mimo. I can help you find a book or publish one.",
  ],
  reader: [
    "Hi, {firstName}! Looking for your next favourite story? Let me help you find it.",
    "Welcome back, {firstName}! What shall we read tonight?",
  ],
  author: [
    "Welcome back, {firstName}! Shall we bring another story to life?",
    "Hi, {firstName}! Your desk is ready. What are we writing today?",
  ],
  editor: [
    "Hi, {firstName}! Ready to help an author finish their book?",
    "Welcome back, {firstName}! Let's look at your service desk.",
  ],
  publisher: [
    "Welcome back, {firstName}! Shall we move a manuscript forward today?",
    "Hi, {firstName}! Your publishing desk is ready.",
  ],
  designer: [
    "Hi, {firstName}! Let's make a cover or poster that sells the story.",
    "Welcome back, {firstName}! Your studio desk is ready.",
  ],
  promoter: [
    "Hi, {firstName}! Ready to help a book find its readers?",
    "Welcome back, {firstName}! Let's plan the next launch.",
  ],
  reviewer: [
    "Hi, {firstName}! Ready to share what a story did to you?",
    "Welcome back, {firstName}! Let's find a book worth reviewing.",
  ],
};

export const MIMO_CONTEXT = [
  { key: "upload_success", label: "Book uploaded", state: "celebration" as MimoState },
  { key: "published", label: "Book published", state: "celebration" as MimoState },
  { key: "first_sale", label: "First sale", state: "celebration" as MimoState },
  { key: "sale", label: "New sale", state: "celebration" as MimoState },
  { key: "empty_library", label: "Empty library", state: "reading" as MimoState },
  { key: "empty_dashboard", label: "Empty author dashboard", state: "writing" as MimoState },
  { key: "thinking", label: "AI processing", state: "thinking" as MimoState },
  { key: "failed_upload", label: "Failed upload", state: "error" as MimoState },
  { key: "new_order", label: "New marketplace order", state: "welcome" as MimoState },
  { key: "order_completed", label: "Completed order", state: "celebration" as MimoState },
  { key: "wallet_update", label: "Wallet update", state: "explaining" as MimoState },
  { key: "error", label: "Something failed", state: "error" as MimoState },
];

export const DEFAULT_CONTEXTUAL: MimoContextual = {
  upload_success: ["Beautiful work, {firstName}! Your manuscript has been uploaded successfully."],
  published: ["You did it! Your book is officially published!"],
  first_sale: ["Congratulations, {firstName}! You've made your first sale!"],
  sale: ["You made a sale, {firstName}! Open Earnings to see the real amount."],
  empty_library: ["Your bookshelf is waiting for its first story. Let's discover something wonderful!"],
  empty_dashboard: ["Every great book starts somewhere. Let's publish your first book."],
  thinking: ["Give me a moment to think..."],
  failed_upload: ["Something went wrong with the upload. Let's try again."],
  new_order: ["Exciting news! You've received a new order."],
  order_completed: ["Another successful project. Well done!"],
  wallet_update: ["Your wallet has a new entry, {firstName}. Open Earnings to see the real details."],
  error: ["Something did not go through. Let's try again."],
};

export const DEFAULT_ONBOARDING: MimoOnboardingStep[] = [
  { title: "Welcome to BookVerse", text: "Hi! I'm Mimo, your BookVerse companion. Welcome to our literary universe!" },
  { title: "Let's set up your experience", text: "Let's set up your experience." },
  { title: "What brings you here?", text: "Are you here to read, publish, offer services or discover new opportunities?" },
  { title: "Let me show you around", text: "Let me show you around!" },
];

export const DEFAULT_SETTINGS: MimoSettings = {
  voiceDefault: false,
  greetingBubble: true,
  bubbleSeconds: 9,
  showPublicPages: true,
};

export const MIMO_INTENTS = [
  { id: "read", label: "I'm here to read", role: "reader", href: "/discover" },
  { id: "publish", label: "I'm here to publish", role: "author", href: "/dashboard/books/new" },
  { id: "services", label: "I want to offer services", role: "editor", href: "/dashboard/marketplace" },
  { id: "discover", label: "I want to discover opportunities", role: "author", href: "/discover" },
] as const;

export function fillTemplate(template: string, vars: Record<string, string | undefined>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value ? value : key === "firstName" || key === "name" ? "" : match;
  }).replace(/\s+([,.!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

export const timeGreetingKey = (hour: number): "morning" | "afternoon" | "evening" =>
  hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

function pickLine(lines: string[] | undefined, seed: number, fallback: string): string {
  if (!lines || !lines.length) return fallback;
  const list = lines.map((l) => l.trim()).filter(Boolean);
  if (!list.length) return fallback;
  return list[Math.abs(seed) % list.length];
}

/** Greeting for the corner speech bubble (time based). */
export function timeGreeting(config: MimoConfig, input: { firstName?: string | null; hour: number; seed: number }): string {
  const key = timeGreetingKey(input.hour);
  const first = (input.firstName || "").trim();
  if (!first) {
    return pickLine(config.greetings.noName, input.seed, fillTemplate(DEFAULT_GREETINGS.noName[0], {}));
  }
  const lines =
    input.seed % 3 === 0 && config.greetings.generic?.length
      ? config.greetings.generic
      : config.greetings[key]?.length
        ? config.greetings[key]
        : config.greetings.generic;
  const line = pickLine(lines, input.seed, DEFAULT_GREETINGS[key][0]);
  return fillTemplate(line, { firstName: first, name: first });
}

/** Greeting for opening Mimo's chat (role aware). */
export function roleGreeting(config: MimoConfig, input: { firstName?: string | null; role?: string | null; hour: number; seed: number }): string {
  const first = (input.firstName || "").trim();
  if (!first) return timeGreeting(config, input);
  const role = input.role || "reader";
  const roleLines = config.greetings[role]?.length ? config.greetings[role] : config.greetings.reader;
  if (roleLines?.length && input.seed % 2 === 0) {
    return fillTemplate(pickLine(roleLines, input.seed, DEFAULT_GREETINGS.reader[0]), { firstName: first, name: first });
  }
  return timeGreeting(config, input);
}

/** Contextual message from admin settings, or the built-in line. */
export function contextMessage(
  config: MimoConfig,
  key: string,
  vars: Record<string, string | undefined>,
  seed = 0,
): string {
  const fallbackList = DEFAULT_CONTEXTUAL[key] ?? DEFAULT_CONTEXTUAL.error;
  const lines = config.contextual?.[key]?.length ? config.contextual[key] : fallbackList;
  const line = pickLine(lines, seed, fallbackList[0]);
  const filled = fillTemplate(line, vars);
  // Remove a dangling "!" or "," left when a name is missing.
  return filled.replace(/^Hi,?!/i, "Hi!").replace(/^Welcome back,?!/i, "Welcome back!").replace(/^Congratulations,?!/i, "Congratulations!").trim();
}

export function stateForPath(pathname: string): MimoState {
  if (pathname === "/login" || pathname === "/register" || pathname === "/welcome") return "welcome";
  if (pathname.startsWith("/dashboard/studio") || pathname.startsWith("/dashboard/books")) return "writing";
  if (pathname.startsWith("/discover") || pathname.startsWith("/books") || pathname.startsWith("/dashboard/library") || pathname.startsWith("/services") || pathname.startsWith("/clubs")) return "reading";
  if (pathname.startsWith("/dashboard/chat")) return "idle";
  return "idle";
}

/** Paths where the floating Mimo stays out of the way. */
export function isMimoHiddenPath(pathname: string): boolean {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/read/") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/verify-email") ||
    // The full-page chat already is Mimo. The Studio editor is a full-screen tool
    // where the floating companion would cover the properties panel on phones.
    pathname === "/dashboard/chat" ||
    /^\/dashboard\/studio\/(?!planner(?:\/|$))[^/]+\/?$/.test(pathname)
  );
}
