export const PLATFORM_FEE_BPS = 1500; // 15% platform share of a sale

export function formatMoney(kobo: number, currency = "NGN"): string {
  const amount = (kobo || 0) / 100;
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `₦${amount.toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
  }
}

/** Plain amount without the currency symbol, for tight UI spots. */
export function formatAmount(kobo: number, currency = "NGN"): string {
  const amount = (kobo || 0) / 100;
  try {
    return new Intl.NumberFormat("en-NG", {
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount) + (currency === "NGN" ? "" : ` ${currency}`);
  } catch {
    return String(amount);
  }
}

export function splitSale(amountKobo: number) {
  const clamped = Math.max(0, Math.round(amountKobo));
  const platform = Math.round((clamped * PLATFORM_FEE_BPS) / 10000);
  return {
    amountKobo: clamped,
    platformFeeKobo: platform,
    authorShareKobo: clamped - platform,
  };
}

export function nairaToKobo(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 100);
}

export function parsePriceInput(value: unknown): number {
  const n = typeof value === "number" ? value : Number(String(value ?? "").replace(/[₦,\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) return 0;
  return nairaToKobo(n);
}

export function humanDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function relativeTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const diff = Date.now() - date.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return humanDate(date);
}
