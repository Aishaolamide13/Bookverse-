import { formatMoney } from "./money";

/**
 * BookVerse prices are authored in Naira (NGN). A reader sees and pays in the
 * currency of the country they browse from. BookVerse only offers a currency
 * that Paystack can actually charge, so no reader is shown a price we cannot take.
 */
export const SUPPORTED_CURRENCIES = ["NGN", "GHS", "ZAR", "KES", "USD"] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

/** Country (ISO 3166-1 alpha-2) to the currency Paystack can charge there. */
const COUNTRY_CURRENCY: Record<string, CurrencyCode> = {
  NG: "NGN",
  GH: "GHS",
  ZA: "ZAR",
  KE: "KES",
};

/** Country used only when the request carries no country hint at all. */
export const DEFAULT_COUNTRY = (process.env.DEFAULT_COUNTRY || "NG").trim().toUpperCase();

export function isSupportedCurrency(value: unknown): value is CurrencyCode {
  return typeof value === "string" && (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

/** Local currency for a country. Everywhere outside our African markets pays in USD. */
export function currencyForCountry(country?: string | null): CurrencyCode {
  const code = (country || "").trim().toUpperCase();
  return COUNTRY_CURRENCY[code] ?? "USD";
}

/**
 * Naira per one unit of the local currency. The owner sets these rates in the
 * environment (`FX_NGN_PER_USD`, ...). The defaults are starting points, not a
 * live exchange rate, so update them before you take real money.
 */
const FALLBACK_RATES: Record<CurrencyCode, number> = {
  NGN: 1,
  USD: 1600,
  GHS: 110,
  ZAR: 88,
  KES: 12.4,
};

export function ngnPerUnit(currency: CurrencyCode): number {
  if (currency === "NGN") return 1;
  const raw = Number(process.env[`FX_NGN_PER_${currency}`] ?? "");
  return Number.isFinite(raw) && raw > 0 ? raw : FALLBACK_RATES[currency];
}

/**
 * Convert a Naira amount (in kobo) to the smallest unit of the local currency.
 * Whole local units only, rounded up so a reader never pays less than the Naira
 * price, and never below one unit: Paystack rejects tiny charges.
 */
export function convertFromNgnKobo(kobo: number, currency: CurrencyCode): number {
  const nairaKobo = Math.max(0, Math.round(kobo || 0));
  if (currency === "NGN" || nairaKobo === 0) return nairaKobo;
  const rate = ngnPerUnit(currency);
  if (!rate) return 0;
  const units = nairaKobo / 100 / rate;
  return Math.max(100, Math.ceil(units) * 100);
}

/** Price of a Naira-priced book, shown in the reader's currency. */
export function localPrice(kobo: number, currency: CurrencyCode): string {
  return formatMoney(convertFromNgnKobo(kobo, currency), currency);
}

export function currencyName(currency: string): string {
  try {
    return (
      new Intl.DisplayNames(["en"], { type: "currency" }).of(currency) ?? currency
    );
  } catch {
    return currency;
  }
}

export type PaymentMethod = { id: string; label: string; note: string };

/**
 * What a reader in this currency can pay with. Card, bank transfer (which
 * includes OPay and the Paystack transfer account), and USSD all run inside
 * Paystack checkout, so BookVerse never touches card or wallet details.
 */
export function paymentMethodsFor(currency: CurrencyCode): PaymentMethod[] {
  switch (currency) {
    case "NGN":
      return [
        { id: "card", label: "Card or Apple Pay", note: "Visa, Mastercard, Verve, Amex" },
        { id: "opay", label: "OPay", note: "Pay from your OPay wallet" },
        { id: "bank_transfer", label: "Bank transfer", note: "Paystack transfer account" },
        { id: "ussd", label: "USSD", note: "Pay from your phone" },
      ];
    case "GHS":
      return [
        { id: "card", label: "Card", note: "Visa, Mastercard" },
        { id: "mobile_money", label: "Mobile money", note: "MTN, Telecel, AirtelTigo" },
        { id: "bank_transfer", label: "Bank transfer", note: "Paystack transfer account" },
      ];
    case "KES":
      return [
        { id: "card", label: "Card", note: "Visa, Mastercard" },
        { id: "mobile_money", label: "M-Pesa", note: "Safaricom and Airtel Money" },
      ];
    case "ZAR":
      return [{ id: "card", label: "Card", note: "Visa, Mastercard, Amex" }];
    default:
      return [{ id: "card", label: "Card", note: "Visa, Mastercard" }];
  }
}

/**
 * Channels to open on Paystack checkout. OPay is a bank option inside
 * `bank_transfer`, so the wallet is available without a separate integration.
 */
export function paystackChannelsFor(currency: CurrencyCode): string[] {
  switch (currency) {
    case "NGN":
      return ["card", "bank_transfer", "ussd", "qr"];
    case "GHS":
      return ["card", "bank_transfer", "mobile_money"];
    case "KES":
      return ["card", "mobile_money"];
    default:
      return ["card"];
  }
}
