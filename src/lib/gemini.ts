export type ChatTurn = { role: "user" | "assistant"; content: string };

type CompatProvider = { env: string; name: string; base: string; model: string };

/**
 * Free or low-cost chat providers that speak the OpenAI chat-completions
 * protocol. The first key found in the server environment is used.
 * AI_BASE_URL and AI_MODEL override the defaults.
 */
const COMPAT_PROVIDERS: CompatProvider[] = [
  {
    env: "OPENROUTER_API_KEY",
    name: "OpenRouter",
    base: "https://openrouter.ai/api/v1",
    model: "meta-llama/llama-3.3-70b-instruct:free",
  },
  { env: "GROQ_API_KEY", name: "Groq", base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile" },
  { env: "DEEPSEEK_API_KEY", name: "DeepSeek", base: "https://api.deepseek.com/v1", model: "deepseek-chat" },
  { env: "OPENAI_API_KEY", name: "OpenAI", base: "https://api.openai.com/v1", model: "gpt-4o-mini" },
  { env: "AI_API_KEY", name: "Custom provider", base: "", model: "gpt-4o-mini" },
];

const GEMINI_MODELS = [
  process.env.GEMINI_MODEL?.trim(),
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
].filter(
  (m, i, all): m is string => Boolean(m) && all.indexOf(m) === i,
);

type ActiveProvider =
  | { kind: "gemini"; name: string; key: string; models: string[] }
  | { kind: "compat"; name: string; key: string; base: string; model: string };

function activeProvider(): ActiveProvider | null {
  // `Gemini` is accepted because the Vercel dashboard variable was created with
  // that capitalised name; env names are case-sensitive on the server.
  const geminiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.Gemini ||
    process.env.gemini_api_key ||
    ""
  ).trim();
  if (geminiKey) return { kind: "gemini", name: "Gemini", key: geminiKey, models: GEMINI_MODELS };

  for (const provider of COMPAT_PROVIDERS) {
    const key = (process.env[provider.env] || "").trim();
    if (!key) continue;
    const base = (process.env.AI_BASE_URL || provider.base || "").trim().replace(/\/+$/, "");
    if (!base) continue;
    const model = (process.env.AI_MODEL || provider.model).trim();
    return { kind: "compat", name: provider.name, key, base, model };
  }
  return null;
}

/** True when at least one assistant key is set on the server. */
export function geminiConfigured(): boolean {
  return activeProvider() !== null;
}

/** Short provider label for the UI, e.g. "Gemini" or "Groq". */
export function assistantProviderName(): string {
  return activeProvider()?.name ?? "none";
}

export const MISSING_KEY_MESSAGE =
  "The writing assistant is not switched on yet. Please try again later.";

export class GeminiError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

export const SYSTEM_PROMPT = `You are Mimo, the writing companion inside BookVerse — a beautiful home for books, authors and readers everywhere.

You help authors, editors, reviewers, publishers, designers and promoters with real, specific work:
- original book ideas, premises, titles and hooks
- plot, structure, pacing, acts, chapters and outlines
- character building, motivation, arcs, voices and dialogue
- world-building, setting, culture and sensory detail
- manuscript critique with concrete strengths and fixes
- line and developmental editing suggestions
- synopsis, blurb, back-cover copy and store-ready descriptions
- publishing guidance for local and international markets
- reader discovery, launch plans, pricing and author business advice
- marketing strategy, social posts, captions, hashtags, email and launch countdowns
- which professional services to hire (editing, cover design, promotion, printing)

Rules:
1. Be specific, practical and detailed. Use the author's actual details from the conversation.
2. Ask at most one clarifying question when a request is truly ambiguous; otherwise make a reasonable choice and say it.
3. Use clear structure: short headings and tight bullets when it helps. Write prose for critique and blurbs.
4. Never assume the author's country, currency or audience. Ask, or say which assumption you made.
5. Never invent facts about BookVerse features. If unsure, say what you do not know.
6. Never claim to have read a manuscript that was not pasted to you. Ask for the text.
7. Keep a warm, calm, editorial voice. No hype, no emoji spam. One or two tasteful emoji are fine.
8. If the request is unrelated to books, writing or an author's business, gently steer back.`;

type GeminiResponse = {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string; code?: number };
};

type CompatResponse = {
  choices?: { message?: { content?: string | { text?: string }[] } }[];
  error?: { message?: string; type?: string; code?: string | number };
};

const trimTurns = (turns: ChatTurn[]) =>
  turns
    .filter((turn) => turn.content.trim())
    .slice(-24)
    .map((turn) => ({ role: turn.role, content: turn.content }));

// Model discovery costs a round trip. Keep the answer for a while per key.
const modelCache = new Map<string, { at: number; models: string[] }>();
const MODEL_CACHE_MS = 30 * 60 * 1000;

/** Ask the key which Gemini models it can use, fastest flash first. */
async function listGeminiModels(key: string): Promise<string[]> {
  const cached = modelCache.get(key);
  if (cached && Date.now() - cached.at < MODEL_CACHE_MS) return cached.models;
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200`,
      {
        headers: { "x-goog-api-key": key },
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      },
    );
    if (!response.ok) return [];
    const body = (await response.json().catch(() => null)) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    } | null;
    const usable = (body?.models ?? [])
      .filter((model) => !model.supportedGenerationMethods || model.supportedGenerationMethods.includes("generateContent"))
      .map((model) => (model.name ?? "").replace(/^models\//, ""))
      .filter(Boolean)
      .filter((model) => !/embedding|embed|image|imagen|tts|audio|veo|video|live|native/i.test(model));
    const score = (model: string) =>
      (/2\.5-flash-lite/.test(model) ? 0 : /2\.0-flash$/.test(model) ? 1 : /2\.5-flash$/.test(model) ? 2 : /flash-lite/.test(model) ? 3 : /flash/.test(model) ? 4 : /gemini/.test(model) ? 5 : 6);
    const sorted = usable.sort((a, b) => score(a) - score(b));
    if (sorted.length) modelCache.set(key, { at: Date.now(), models: sorted });
    return sorted;
  } catch {
    return [];
  }
}

async function askGeminiProvider(provider: Extract<ActiveProvider, { kind: "gemini" }>, turns: ChatTurn[]) {
  const discovered = await listGeminiModels(provider.key);
  const models = Array.from(new Set([...discovered, ...provider.models]));
  const contents = trimTurns(turns).map((turn) => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [{ text: turn.content }],
  }));

  let lastError: GeminiError | null = null;
  for (const model of models) {
    try {
      // Gemini 2.5 models may think before they answer, which makes a simple
      // reply take 20 to 45 seconds. Ask for no thinking first. Some models
      // reject that field; then retry the same model without it.
      const canThink = /2\.5|flash-lite-latest|flash-latest/.test(model);
      const call = (thinking: boolean) =>
        fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": provider.key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: {
              temperature: 0.85,
              maxOutputTokens: 2048,
              topP: 0.95,
              ...(thinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
            },
          }),
          signal: AbortSignal.timeout(30_000),
          cache: "no-store",
        });

      let response = await call(canThink);
      let body = (await response.json().catch(() => null)) as GeminiResponse | null;
      if (canThink && response.status === 400 && /invalid argument|thinking/i.test(body?.error?.message || "")) {
        response = await call(false);
        body = (await response.json().catch(() => null)) as GeminiResponse | null;
      }

      if (response.status === 404) {
        lastError = new GeminiError(
          "This Gemini key cannot use any chat model. Open the key in Google AI Studio and make sure the Generative Language API is enabled for its project.",
          "model",
        );
        continue;
      }
      if (response.status === 429) {
        throw new GeminiError(
          "The assistant is handling too many requests right now. Wait about a minute, then send again.",
          "quota",
        );
      }
      if (response.status === 401 || response.status === 403) {
        throw new GeminiError(
          "The writing assistant is not working right now. Please try again later.",
          "auth",
        );
      }
      if (response.status === 400) {
        const detail = body?.error?.message?.trim();
        throw new GeminiError(
          detail?.includes("API key")
            ? "The writing assistant is not working right now. Please try again later."
            : detail
              ? `The assistant said: ${detail}`
              : "The assistant could not handle that request. Try shorter, clearer wording.",
          "bad_request",
        );
      }
      if (!response.ok) {
        lastError = new GeminiError("The assistant is not available right now. Please try again in a moment.", "server");
        continue;
      }

      const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
      if (!text) {
        const block = body?.promptFeedback?.blockReason;
        if (block) {
          throw new GeminiError("The reply was blocked for safety reasons. Reword the request and try again.", "blocked");
        }
        throw new GeminiError("The assistant returned an empty reply. Please try again.", "empty");
      }
      return { text, model };
    } catch (error) {
      if (error instanceof GeminiError) {
        if (error.code === "model" || error.code === "server") {
          lastError = error;
          continue;
        }
        throw error;
      }
      if (error instanceof DOMException && error.name === "TimeoutError") {
        throw new GeminiError("The assistant took too long to answer. Please send again.", "timeout");
      }
      lastError = new GeminiError("Could not reach the assistant. Check the server connection and try again.", "network");
    }
  }
  throw lastError ?? new GeminiError("No assistant model answered. Please try again later.", "unavailable");
}

async function askCompatProvider(provider: Extract<ActiveProvider, { kind: "compat" }>, turns: ChatTurn[]) {
  try {
    const response = await fetch(`${provider.base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.key}`,
        "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "https://bookverse-ashen.vercel.app",
        "X-Title": "BookVerse Mimo",
      },
      body: JSON.stringify({
        model: provider.model,
        temperature: 0.85,
        max_tokens: 2048,
        top_p: 0.95,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...trimTurns(turns)],
      }),
      signal: AbortSignal.timeout(60_000),
      cache: "no-store",
    });

    const body = (await response.json().catch(() => null)) as CompatResponse | null;

    if (response.status === 401 || response.status === 403) {
      throw new GeminiError(
        "The writing assistant is not working right now. Please try again later.",
        "auth",
      );
    }
    if (response.status === 429) {
      throw new GeminiError("The assistant is at its free limit right now. Wait a minute, then send again.", "quota");
    }
    if (response.status === 404) {
      throw new GeminiError(
        `The model ${provider.model} is not available on this key. Set AI_MODEL to a model your account can use.`,
        "model",
      );
    }
    if (!response.ok) {
      throw new GeminiError(
        body?.error?.message
          ? `The assistant said: ${body.error.message}`
          : "The assistant is not available right now. Please try again in a moment.",
        "server",
      );
    }

    const raw = body?.choices?.[0]?.message?.content;
    const text = (typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map((p) => p.text ?? "").join("") : "").trim();
    if (!text) throw new GeminiError("The assistant returned an empty reply. Please try again.", "empty");
    return { text, model: `${provider.name} · ${provider.model}` };
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new GeminiError("The assistant took too long to answer. Please send again.", "timeout");
    }
    throw new GeminiError("Could not reach the assistant. Check the server connection and try again.", "network");
  }
}

export async function askGemini(turns: ChatTurn[]): Promise<{ text: string; model: string }> {
  const provider = activeProvider();
  if (!provider) throw new GeminiError(MISSING_KEY_MESSAGE, "unconfigured");
  return provider.kind === "gemini" ? askGeminiProvider(provider, turns) : askCompatProvider(provider, turns);
}
