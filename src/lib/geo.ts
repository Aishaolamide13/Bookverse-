import { headers } from "next/headers";
import { currencyForCountry, DEFAULT_COUNTRY, type CurrencyCode } from "./currency";

/**
 * Country of the current request. Hosting platforms put the country in a header
 * (`x-vercel-ip-country`). No third-party lookup and no IP is stored.
 */
export async function viewerCountry(): Promise<string> {
  try {
    const h = await headers();
    const raw =
      h.get("x-vercel-ip-country") ||
      h.get("cf-ipcountry") ||
      h.get("x-country-code") ||
      "";
    const code = raw.trim().toUpperCase();
    return /^[A-Z]{2}$/.test(code) ? code : DEFAULT_COUNTRY;
  } catch {
    return DEFAULT_COUNTRY;
  }
}

export async function viewerCurrency(): Promise<CurrencyCode> {
  return currencyForCountry(await viewerCountry());
}
