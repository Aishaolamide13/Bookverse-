import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { formatMoney, parsePriceInput, splitSale } from "../src/lib/money";
import { saleLines, signedBalance } from "../src/lib/ledger";
import { generateCampaign, campaignToText } from "../src/lib/campaign";
import { TEMPLATES, emptyDesign } from "../src/lib/studio";
import { splitStatements } from "../src/lib/db";
import { verifyWebhookSignature } from "../src/lib/paystack";
import {
  convertFromNgnKobo,
  currencyForCountry,
  localPrice,
  paystackChannelsFor,
} from "../src/lib/currency";

describe("money", () => {
  it("formats Naira without hiding kobo fractions", () => {
    expect(formatMoney(450000)).toContain("4,500");
    expect(formatMoney(0)).toContain("0");
  });

  it("parses typed prices into kobo", () => {
    expect(parsePriceInput("3,500")).toBe(350000);
    expect(parsePriceInput("₦2,000.50")).toBe(200050);
    expect(parsePriceInput("rubbish")).toBe(0);
    expect(parsePriceInput(-5)).toBe(0);
  });

  it("splits a sale into author and platform shares that add up", () => {
    for (const amount of [100, 450000, 999999, 1]) {
      const split = splitSale(amount);
      expect(split.authorShareKobo + split.platformFeeKobo).toBe(amount);
      expect(split.authorShareKobo).toBeGreaterThanOrEqual(0);
    }
    const sale = splitSale(10000);
    expect(sale).toEqual({ amountKobo: 10000, platformFeeKobo: 1500, authorShareKobo: 8500 });
  });
});

describe("multi-currency pricing", () => {
  it("picks the currency Paystack charges in that country", () => {
    expect(currencyForCountry("NG")).toBe("NGN");
    expect(currencyForCountry("gh")).toBe("GHS");
    expect(currencyForCountry("ZA")).toBe("ZAR");
    expect(currencyForCountry("KE")).toBe("KES");
    expect(currencyForCountry("US")).toBe("USD");
    expect(currencyForCountry("GB")).toBe("USD");
    expect(currencyForCountry("")).toBe("USD");
  });

  it("keeps Naira prices exact and converts the rest to whole local units", () => {
    expect(convertFromNgnKobo(450000, "NGN")).toBe(450000);
    expect(convertFromNgnKobo(0, "USD")).toBe(0);
    for (const currency of ["USD", "GHS", "ZAR", "KES"] as const) {
      const converted = convertFromNgnKobo(450000, currency);
      expect(converted % 100).toBe(0);
      expect(converted).toBeGreaterThanOrEqual(100);
    }
    expect(convertFromNgnKobo(450000, "USD")).toBe(300); // 4500 Naira / 1600 = $3
    expect(localPrice(450000, "USD")).toContain("3");
  });

  it("opens card, OPay and transfer channels for Nigeria only", () => {
    const ngn = paystackChannelsFor("NGN");
    expect(ngn).toContain("card");
    expect(ngn).toContain("bank_transfer");
    expect(ngn).toContain("ussd");
    expect(paystackChannelsFor("USD")).toEqual(["card"]);
  });
});

describe("double-entry ledger", () => {
  it("builds balanced sale lines", () => {
    const lines = saleLines("user-1", 450000, 382500);
    const debit = lines.filter((l) => l.direction === "debit").reduce((s, l) => s + l.amountKobo, 0);
    const credit = lines.filter((l) => l.direction === "credit").reduce((s, l) => s + l.amountKobo, 0);
    expect(debit).toBe(credit);
    expect(debit).toBe(450000);
  });

  it("calculates credit-minus-debit balances", () => {
    const entries = [
      { account: "user:1:available", direction: "credit", amount_kobo: 8500 },
      { account: "user:1:available", direction: "debit", amount_kobo: 2500 },
      { account: "user:2:available", direction: "credit", amount_kobo: 9999 },
    ];
    expect(signedBalance(entries, "user:1:available")).toBe(6000);
    expect(signedBalance(entries, "user:2:available")).toBe(9999);
  });
});

describe("campaign planner", () => {
  const campaign = generateCampaign({
    bookTitle: "The Salt Road",
    author: "Amaka Obi",
    genre: "Literary Fiction",
    objective: "Sell 150 copies in 30 days",
    durationDays: 14,
    startDate: "2026-01-10",
    seed: 42,
  });

  it("creates a complete, editable campaign", () => {
    expect(campaign.calendar).toHaveLength(14);
    expect(campaign.emails.length).toBeGreaterThanOrEqual(3);
    expect(campaign.audience.name.length).toBeGreaterThan(4);
    expect(campaign.angles.length).toBeGreaterThanOrEqual(3);
    expect(campaign.countdown.length).toBeGreaterThan(2);
    expect(campaign.hashtags.length).toBeGreaterThan(2);
    expect(campaign.calendar[0].caption.length).toBeGreaterThan(20);
    expect(campaign.calendar[13].date).toBe("2026-01-23");
  });

  it("is deterministic for a fixed seed and exports text", () => {
    const again = generateCampaign({
      bookTitle: "The Salt Road",
      author: "Amaka Obi",
      genre: "Literary Fiction",
      objective: "Sell 150 copies in 30 days",
      durationDays: 14,
      startDate: "2026-01-10",
      seed: 42,
    });
    expect(again.calendar[0].caption).toBe(campaign.calendar[0].caption);
    const text = campaignToText(campaign, "The Salt Road");
    expect(text).toContain("CONTENT CALENDAR");
    expect(text).toContain("Day 1");
    expect(text).toContain("READER PROFILE");
  });
});

describe("studio templates", () => {
  it("ships the full template set with valid geometry", () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(15);
    const names = new Set(TEMPLATES.map((t) => t.name));
    expect(names.size).toBe(TEMPLATES.length);
    for (const template of TEMPLATES) {
      expect(template.data.width).toBe(1080);
      expect(template.data.height).toBeGreaterThanOrEqual(1080);
      for (const el of template.data.elements) {
        expect(el.w).toBeGreaterThan(0);
        expect(el.h).toBeGreaterThan(0);
        expect(el.opacity).toBeGreaterThan(0);
      }
    }
    const blank = emptyDesign();
    expect(blank.elements).toHaveLength(0);
  });
});

describe("sql splitting", () => {
  it("keeps quoted semicolons and comments inside one statement", () => {
    const sql = `create table a (name text default 'x;y'); -- a comment;\ncreate table b (id int);`;
    const statements = splitStatements(sql);
    expect(statements).toHaveLength(2);
    expect(statements[0]).toContain("'x;y'");
  });
});

describe("paystack webhook signatures", () => {
  it("accepts a signature made with the secret and rejects a wrong one", () => {
    const previous = process.env.PAYSTACK_SECRET_KEY;
    process.env.PAYSTACK_SECRET_KEY = "sk_test_bookverse";
    const body = JSON.stringify({ event: "charge.success", data: { reference: "bv_1", amount: 100 } });
    const good = createHmac("sha512", "sk_test_bookverse").update(body).digest("hex");
    expect(verifyWebhookSignature(body, good)).toBe(true);
    expect(verifyWebhookSignature(body, "0".repeat(128))).toBe(false);
    expect(verifyWebhookSignature(body, null)).toBe(false);
    if (previous === undefined) delete process.env.PAYSTACK_SECRET_KEY;
    else process.env.PAYSTACK_SECRET_KEY = previous;
  });
});
