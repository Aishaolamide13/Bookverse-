import { assertSameOrigin, clientKey, handleError, json, rateLimit, readJson } from "@/lib/http";
import { confirmVerificationToken } from "@/lib/verify";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await rateLimit(clientKey(req, "verify-confirm"), 30, 600);
    const body = await readJson<{ token?: string }>(req);
    const result = await confirmVerificationToken(String(body.token ?? ""));
    if (!result.ok) return json({ ok: false, error: result.error }, 400);
    return json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
