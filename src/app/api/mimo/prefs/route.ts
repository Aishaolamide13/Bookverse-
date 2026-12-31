import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { handleError, json, readJson, assertSameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Save Mimo preferences on the signed-in user's account: voice, onboarding, intent. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await getCurrentUser();
    if (!user) return json({ ok: true, saved: false });
    const body = await readJson<{
      onboardingDone?: boolean;
      voice?: boolean;
      voiceURI?: string;
      intent?: string;
      tourSkipped?: boolean;
    }>(req);
    const patch: Record<string, unknown> = {};
    if (typeof body.onboardingDone === "boolean") patch.onboardingDone = body.onboardingDone;
    if (typeof body.tourSkipped === "boolean") patch.tourSkipped = body.tourSkipped;
    if (typeof body.voice === "boolean") patch.voice = body.voice;
    if (typeof body.voiceURI === "string") patch.voiceURI = body.voiceURI.slice(0, 300);
    if (typeof body.intent === "string" && /^[a-z]{2,24}$/.test(body.intent)) patch.intent = body.intent;
    if (!Object.keys(patch).length) return json({ ok: true, saved: false });

    const rows = await query<{ mimo_prefs: Record<string, unknown> | null }>(
      "update users set mimo_prefs = coalesce(mimo_prefs, '{}'::jsonb) || $2::jsonb where id = $1 returning mimo_prefs",
      [user.id, JSON.stringify(patch)],
    );
    return json({ ok: true, saved: true, prefs: rows[0]?.mimo_prefs ?? patch });
  } catch (error) {
    return handleError(error);
  }
}
