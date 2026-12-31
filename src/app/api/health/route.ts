import { query } from "@/lib/db";
import { geminiConfigured, assistantProviderName } from "@/lib/gemini";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    await query("select 1 as ok");
    return Response.json({
      ok: true,
      service: "BookVerse",
      database: "ok",
      latencyMs: Date.now() - started,
      payments: process.env.PAYSTACK_SECRET_KEY ? "configured" : "unconfigured",
      ai: geminiConfigured() ? "configured" : "unconfigured",
      aiProvider: assistantProviderName(),
      time: new Date().toISOString(),
    });
  } catch {
    return Response.json({ ok: false, service: "BookVerse", database: "error" }, { status: 503 });
  }
}
