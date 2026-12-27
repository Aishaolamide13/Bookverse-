export type ChatTurn = { role: "user" | "assistant"; content: string };

const MODELS = [process.env.GEMINI_MODEL?.trim(), "gemini-2.5-flash", "gemini-2.0-flash"].filter(
  (m, i, all): m is string => Boolean(m) && all.indexOf(m) === i,
);

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export class GeminiError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

export const SYSTEM_PROMPT = `You are Momo, the writing companion inside BookVerse — a bookish home for Nigerian authors and readers, built by AAO Techsol.

You help authors, editors, reviewers, publishers, designers and promoters with real, specific work:
- original book ideas, premises, titles and hooks
- plot, structure, pacing, acts, chapters and outlines
- character building, motivation, arcs, voices and dialogue
- world-building, setting, culture and sensory detail
- manuscript critique with concrete strengths and fixes
- line and developmental editing suggestions
- synopsis, blurb, back-cover copy and Amazon-style descriptions
- publishing guidance for Nigeria and international markets
- reader discovery, launch plans, pricing and author business advice
- marketing strategy, social posts, captions, hashtags, email and launch countdowns
- which professional services to hire (editing, cover design, promotion, printing)

Rules:
1. Be specific, practical and detailed. Use the author's actual details from the conversation.
2. Ask at most one clarifying question when a request is truly ambiguous; otherwise make a reasonable choice and say it.
3. Use clear structure: short headings and tight bullets when it helps. Write prose for critique and blurbs.
4. For Nigerian authors, mention Naira, local bookshops, WhatsApp and Instagram communities, and relevant realities when useful.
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

export async function askGemini(turns: ChatTurn[]): Promise<{ text: string; model: string }> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new GeminiError(
      "The writing assistant needs a Google Gemini key. Add GEMINI_API_KEY to the server environment, then restart the app.",
      "unconfigured",
    );
  }

  const contents = turns.slice(-24).map((turn) => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [{ text: turn.content }],
  }));

  let lastError: GeminiError | null = null;
  for (const model of MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            generationConfig: { temperature: 0.85, maxOutputTokens: 2048, topP: 0.95 },
            safetySettings: [],
          }),
          signal: AbortSignal.timeout(45_000),
          cache: "no-store",
        },
      );

      const body = (await response.json().catch(() => null)) as GeminiResponse | null;

      if (response.status === 404) {
        lastError = new GeminiError(`The model ${model} is not available on this key. Trying another.`, "model");
        continue;
      }
      if (response.status === 429) {
        throw new GeminiError(
          "Gemini is handling too many requests right now. Wait about a minute, then send again.",
          "quota",
        );
      }
      if (response.status === 401 || response.status === 403) {
        throw new GeminiError(
          "Gemini rejected the API key. Check GEMINI_API_KEY in the server environment.",
          "auth",
        );
      }
      if (response.status === 400) {
        throw new GeminiError(
          body?.error?.message?.includes("API key")
            ? "That Gemini API key is not valid. Create a new key in Google AI Studio and update GEMINI_API_KEY."
            : "Gemini could not handle that request. Try shorter, clearer wording.",
          "bad_request",
        );
      }
      if (!response.ok) {
        lastError = new GeminiError("Gemini is not available right now. Please try again in a moment.", "server");
        continue;
      }

      const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
      if (!text) {
        const block = body?.promptFeedback?.blockReason;
        if (block) {
          throw new GeminiError(
            "Gemini blocked that response for safety reasons. Reword the request and try again.",
            "blocked",
          );
        }
        throw new GeminiError("Gemini returned an empty reply. Please try again.", "empty");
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
        throw new GeminiError("Gemini took too long to answer. Please send again.", "timeout");
      }
      lastError = new GeminiError("Could not reach Gemini. Check the server connection and try again.", "network");
    }
  }
  throw lastError ?? new GeminiError("No Gemini model answered. Please try again later.", "unavailable");
}
