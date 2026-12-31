import { requireAdminApi, logAdmin } from "@/lib/admin";
import { query } from "@/lib/db";
import { handleError, json, readJson } from "@/lib/http";
import { getMimoConfig, sanitizeContextual, sanitizeGreetings, sanitizeOnboarding, sanitizeSettings } from "@/lib/mimo";

export const dynamic = "force-dynamic";

/** Read the current Mimo configuration (including uploaded asset URLs). */
export async function GET() {
  try {
    const auth = await requireAdminApi();
    if ("response" in auth) return auth.response;
    return json({ ok: true, config: await getMimoConfig() });
  } catch (error) {
    return handleError(error);
  }
}

/** Save global toggle, greetings, contextual lines, onboarding steps and assistant settings. */
export async function PATCH(req: Request) {
  try {
    const auth = await requireAdminApi();
    if ("response" in auth) return auth.response;
    const body = await readJson<{
      enabled?: boolean;
      greetings?: unknown;
      contextual?: unknown;
      onboarding?: unknown;
      settings?: unknown;
    }>(req);
    const current = await getMimoConfig();
    const enabled = typeof body.enabled === "boolean" ? body.enabled : current.enabled;
    const greetings = body.greetings !== undefined ? sanitizeGreetings(body.greetings) : current.greetings;
    const contextual = body.contextual !== undefined ? sanitizeContextual(body.contextual) : current.contextual;
    const onboarding = body.onboarding !== undefined ? sanitizeOnboarding(body.onboarding) : current.onboarding;
    const settings = body.settings !== undefined ? sanitizeSettings(body.settings) : current.settings;

    await query(
      `insert into mimo_settings (id, enabled, greetings, contextual, onboarding, settings, updated_by, updated_at)
       values ('global', $1, $2::jsonb, $3::jsonb, $4::jsonb, $5::jsonb, $6, now())
       on conflict (id) do update set
         enabled = excluded.enabled,
         greetings = excluded.greetings,
         contextual = excluded.contextual,
         onboarding = excluded.onboarding,
         settings = excluded.settings,
         updated_by = excluded.updated_by,
         updated_at = now()`,
      [
        enabled,
        JSON.stringify(greetings),
        JSON.stringify(contextual),
        JSON.stringify(onboarding),
        JSON.stringify(settings),
        auth.admin.id,
      ],
    );
    await logAdmin(auth.admin.id, "mimo.settings.update", "mimo", "global", { enabled });
    return json({ ok: true, config: await getMimoConfig() });
  } catch (error) {
    return handleError(error);
  }
}
