import { createHmac, timingSafeEqual } from "node:crypto";

export const PAYSTACK_API = "https://api.paystack.co";

export function paystackConfig() {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() || "";
  const publicKey = process.env.PAYSTACK_PUBLIC_KEY?.trim() || "";
  const mode = secret.startsWith("sk_live") ? "live" : "test";
  return { secret, publicKey, configured: Boolean(secret), mode } as const;
}

export function appUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";
  return raw.replace(/\/$/, "");
}

type InitInput = {
  email: string;
  amountKobo: number;
  currency?: string;
  channels?: string[];
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
};

export async function initializeTransaction(input: InitInput) {
  const { secret, configured } = paystackConfig();
  if (!configured) throw new PaystackError("Paystack is not configured yet.", "unconfigured");

  const response = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountKobo,
      currency: input.currency || "NGN",
      ...(input.channels?.length ? { channels: input.channels } : {}),
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata ?? {},
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const body = (await response.json().catch(() => null)) as
    | { status: boolean; message: string; data?: { authorization_url: string; access_code: string; reference: string } }
    | null;

  if (!response.ok || !body?.status || !body.data?.authorization_url) {
    throw new PaystackError(
      body?.message || "Paystack could not start this payment. Please try again shortly.",
      "init_failed",
    );
  }
  return body.data;
}

export async function verifyTransaction(reference: string) {
  const { secret, configured } = paystackConfig();
  if (!configured) throw new PaystackError("Paystack is not configured yet.", "unconfigured");

  const response = await fetch(`${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(20_000),
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as
    | {
        status: boolean;
        message: string;
        data?: {
          status: string;
          reference: string;
          amount: number;
          currency: string;
          paid_at?: string;
          gateway_response?: string;
        };
      }
    | null;
  if (!response.ok || !body?.status || !body.data) {
    throw new PaystackError(body?.message || "Could not verify this payment.", "verify_failed");
  }
  return body.data;
}

export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.PAYSTACK_WEBHOOK_SECRET?.trim() || process.env.PAYSTACK_SECRET_KEY?.trim() || "";
  if (!secret || !signature) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export class PaystackError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}
