import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Integration test against a real embedded Postgres database.
 * Covers: double-entry wallet math, idempotent verified-payment processing,
 * amount mismatch rejection, and paid-book access.
 */
const dir = path.join(os.tmpdir(), `bv-ledger-test-${Date.now()}`);
process.env.PGLITE_DATA_DIR = dir;
delete process.env.DATABASE_URL;
delete process.env.PAYSTACK_SECRET_KEY;

type DbModule = typeof import("../src/lib/db");
type OrdersModule = typeof import("../src/lib/orders");
type LedgerModule = typeof import("../src/lib/ledger");

let db: DbModule;
let orders: OrdersModule;
let ledger: LedgerModule;

const buyer = randomUUID();
const author = randomUUID();
const book = randomUUID();
const reference = `test_ref_${Date.now()}`;

beforeAll(async () => {
  db = await import("../src/lib/db");
  orders = await import("../src/lib/orders");
  ledger = await import("../src/lib/ledger");
  await db.ensureSchema();
  await db.query(
    "insert into users (id, email, password_hash, name, slug) values ($1,$2,'x','Buyer','buyer'), ($3,$4,'x','Author','author')",
    [buyer, `buyer-${buyer}@test.local`, author, `author-${author}@test.local`],
  );
  await db.query(
    "insert into books (id, author_id, title, slug, description, price_kobo, status, published_at) values ($1,$2,'Test Book',$3,'A test book for the ledger integration tests.',450000,'published',now())",
    [book, author, `test-book-${book}`],
  );
  await db.query(
    `insert into orders (id, buyer_id, book_id, reference, amount_kobo, author_share_kobo, platform_fee_kobo, status, payment_mode)
     values ($1,$2,$3,$4,450000,382500,67500,'pending','test')`,
    [randomUUID(), buyer, book, reference],
  );
});

afterAll(() => {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // The directory is in the OS temp folder and is safe to leave behind.
  }
});

describe("verified payment processing", () => {
  it("refuses to mark an order paid when the verified amount does not match", async () => {
    const result = await orders.markOrderPaid({ reference, verifiedAmountKobo: 100 });
    expect(result.paid).toBe(false);
    const rows = await db.query<{ status: string }>("select status from orders where reference = $1", [reference]);
    expect(rows[0].status).toBe("pending");
  });

  it("does not grant paid access before payment is verified", async () => {
    const bookRow = { id: book, author_id: author, is_free: false, status: "published", price_kobo: 450000 };
    expect(await orders.hasBookAccess(buyer, bookRow)).toBe(false);
  });

  it("marks the order paid once and writes one balanced ledger transaction", async () => {
    const first = await orders.markOrderPaid({ reference, verifiedAmountKobo: 450000, currency: "NGN" });
    expect(first.paid).toBe(true);
    const second = await orders.markOrderPaid({ reference, verifiedAmountKobo: 450000, currency: "NGN" });
    expect(second.paid).toBe(true);

    const txns = await db.query<{ id: string; mode: string }>("select id, mode from ledger_transactions where kind = 'book_sale' and ref = $1", [reference]);
    expect(txns).toHaveLength(1);
    expect(txns[0].mode).toBe("test");
    const entries = await db.query<{ direction: string; amount_kobo: number; account: string }>(
      "select direction, amount_kobo, account from ledger_entries where txn_id = $1",
      [txns[0].id],
    );
    const debit = entries.filter((e) => e.direction === "debit").reduce((s, e) => s + e.amount_kobo, 0);
    const credit = entries.filter((e) => e.direction === "credit").reduce((s, e) => s + e.amount_kobo, 0);
    expect(debit).toBe(credit);
    expect(entries).toHaveLength(3);
    expect(entries.find((e) => e.account === `user:${author}:available`)?.amount_kobo).toBe(382500);
  });

  it("credits the author wallet with the net share as test funds", async () => {
    const wallet = await ledger.getWallet(author);
    expect(wallet.available).toBe(382500);
    expect(wallet.lifetime).toBe(382500);
    expect(wallet.testFunds).toBe(true);
    const other = await ledger.getWallet(buyer);
    expect(other.available).toBe(0);
  });

  it("grants paid-book access after verified payment, and only to the buyer", async () => {
    const bookRow = { id: book, author_id: author, is_free: false, status: "published", price_kobo: 450000 };
    expect(await orders.hasBookAccess(buyer, bookRow)).toBe(true);
    expect(await orders.hasBookAccess(randomUUID(), bookRow)).toBe(false);
    expect(await orders.hasBookAccess(author, bookRow)).toBe(true);
  });

  it("rejects an unbalanced transaction at the ledger layer", async () => {
    await expect(
      ledger.postTransaction(db.query, {
        kind: "broken",
        ref: "broken-1",
        description: "Unbalanced",
        lines: [
          { account: "a", direction: "debit", amountKobo: 100 },
          { account: "b", direction: "credit", amountKobo: 90 },
        ],
      }),
    ).rejects.toThrow(/Unbalanced/);
  });
});
