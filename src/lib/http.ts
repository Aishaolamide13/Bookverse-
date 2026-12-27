import { query } from "./db";
import { AuthError, requireUser, type User } from "./auth";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function json(data: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 200_000): Promise<T> {
  const length = Number(req.headers.get("content-length") || "0");
  if (length > maxBytes) throw new ApiError("That request is too large.", 413);
  const text = await req.text();
  if (text.length > maxBytes) throw new ApiError("That request is too large.", 413);
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError("The request body is not valid JSON.");
  }
}

export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError("Bad origin header.", 403);
  }
  // Browsers label their own fetch requests. Trust the label over proxy header rewrites.
  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return;
  if (site === "cross-site" || site === "same-site") {
    throw new ApiError("This request did not come from BookVerse.", 403);
  }
  const forwarded = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwarded || req.headers.get("host") || new URL(req.url).host;
  let appHost = "";
  try {
    appHost = new URL(process.env.NEXT_PUBLIC_APP_URL || "").host;
  } catch {
    appHost = "";
  }
  const hostname = (value: string) => {
    if (!value) return "";
    try {
      return value.includes("://") ? new URL(value).hostname : new URL(`http://${value}`).hostname;
    } catch {
      return "";
    }
  };
  const originName = hostname(originHost);
  const allowed = [hostname(host), hostname(appHost)].filter(Boolean);
  if (!originName || !allowed.includes(originName)) {
    console.warn("[csrf] origin mismatch", { origin, host, forwarded, appUrl: process.env.NEXT_PUBLIC_APP_URL });
    throw new ApiError("This request did not come from BookVerse.", 403);
  }
}

export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const rows = await query<{ count: number }>(
    `insert into rate_limits (key, count, window_start) values ($1, 1, now())
     on conflict (key) do update set
       count = case when rate_limits.window_start < now() - ($2 || ' seconds')::interval then 1 else rate_limits.count + 1 end,
       window_start = case when rate_limits.window_start < now() - ($2 || ' seconds')::interval then now() else rate_limits.window_start end
     returning count`,
    [key, String(windowSeconds)],
  );
  if ((rows[0]?.count ?? 1) > limit) {
    throw new ApiError("You are doing that too often. Please wait a moment and try again.", 429);
  }
}

export function clientKey(req: Request, scope: string) {
  const forwarded = req.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}

/** Auth + CSRF guard for mutating API routes. */
export async function guard(req: Request, scope?: string, limit = 30, windowSeconds = 60): Promise<User> {
  assertSameOrigin(req);
  const user = await requireUser();
  if (scope) await rateLimit(`${scope}:${user.id}`, limit, windowSeconds);
  return user;
}

export function handleError(error: unknown) {
  if (error instanceof ApiError) return json({ ok: false, error: error.message }, error.status);
  if (error instanceof AuthError) return json({ ok: false, error: error.message }, 401);
  console.error("[api]", error);
  return json({ ok: false, error: "Something went wrong on our side. Please try again." }, 500);
}

export function cleanText(value: unknown, max = 2000, field = "field"): string {
  if (typeof value !== "string") throw new ApiError(`${field} is required.`);
  const trimmed = value.trim();
  if (!trimmed) throw new ApiError(`${field} is required.`);
  if (trimmed.length > max) throw new ApiError(`${field} is too long (max ${max} characters).`);
  return trimmed;
}

export function optionalText(value: unknown, max = 2000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function oneOf<T extends string>(value: unknown, options: readonly T[], field: string): T {
  if (typeof value !== "string" || !options.includes(value as T)) {
    throw new ApiError(`${field} must be one of: ${options.join(", ")}.`);
  }
  return value as T;
}

export function positiveInt(value: unknown, max: number, field: string): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 0 || n > max) throw new ApiError(`${field} must be a whole number between 0 and ${max}.`);
  return n;
}
