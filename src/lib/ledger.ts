import { newId } from "./db";
import type { Queryable } from "./db";

export const HOUSE_CASH = "house:paystack";
export const HOUSE_REVENUE = "house:revenue";

export const userAccount = (userId: string, kind: "available" | "pending" = "available") =>
  `user:${userId}:${kind}`;

export type LedgerLine = { account: string; direction: "debit" | "credit"; amountKobo: number };

export type WalletSummary = {
  available: number;
  pending: number;
  lifetime: number;
  testFunds: boolean;
};

/**
 * Post an immutable, balanced double-entry transaction.
 * Idempotent on (kind, ref): posting the same sale twice does nothing.
 */
export async function postTransaction(
  q: Queryable["q"],
  input: {
    kind: string;
    ref: string;
    description: string;
    mode?: "test" | "live";
    currency?: string;
    lines: LedgerLine[];
  },
): Promise<boolean> {
  const debit = input.lines.filter((l) => l.direction === "debit").reduce((s, l) => s + l.amountKobo, 0);
  const credit = input.lines.filter((l) => l.direction === "credit").reduce((s, l) => s + l.amountKobo, 0);
  if (debit !== credit) throw new Error(`Unbalanced ledger transaction ${input.kind}/${input.ref}`);
  if (input.lines.some((l) => !Number.isInteger(l.amountKobo) || l.amountKobo <= 0)) return false;

  const existing = await q<{ id: string }>(
    "select id from ledger_transactions where kind = $1 and ref = $2",
    [input.kind, input.ref],
  );
  if (existing.length) return false;

  const txnId = newId();
  await q(
    "insert into ledger_transactions (id, kind, ref, description, mode, currency) values ($1,$2,$3,$4,$5,$6)",
    [txnId, input.kind, input.ref, input.description, input.mode ?? "test", input.currency ?? "NGN"],
  );
  for (const line of input.lines) {
    await q(
      "insert into ledger_entries (id, txn_id, account, direction, amount_kobo) values ($1,$2,$3,$4,$5)",
      [newId(), txnId, line.account, line.direction, line.amountKobo],
    );
  }
  return true;
}

export function saleLines(authorId: string, amountKobo: number, authorShareKobo: number): LedgerLine[] {
  const lines: LedgerLine[] = [
    { account: HOUSE_CASH, direction: "debit", amountKobo },
    { account: userAccount(authorId, "available"), direction: "credit", amountKobo: authorShareKobo },
  ];
  const fee = amountKobo - authorShareKobo;
  if (fee > 0) lines.push({ account: HOUSE_REVENUE, direction: "credit", amountKobo: fee });
  return lines;
}

export function signedBalance(
  entries: { account: string; direction: string; amount_kobo: number }[],
  account: string,
): number {
  return entries
    .filter((e) => e.account === account)
    .reduce((sum, e) => sum + (e.direction === "credit" ? e.amount_kobo : -e.amount_kobo), 0);
}

export async function getWallet(userId: string): Promise<WalletSummary & { testOnly: boolean }> {
  const { query } = await import("./db");
  const rows = await query<{ account: string; direction: string; amount_kobo: number }>(
    "select account, direction, amount_kobo from ledger_entries where account like $1",
    [`user:${userId}:%`],
  );
  const available = signedBalance(rows, userAccount(userId, "available"));
  const pending = signedBalance(rows, userAccount(userId, "pending"));
  const lifetime = rows
    .filter((e) => e.account === userAccount(userId, "available") && e.direction === "credit")
    .reduce((s, e) => s + e.amount_kobo, 0);
  const live = await query<{ n: number }>(
    `select count(*)::int as n from ledger_entries e
     join ledger_transactions t on t.id = e.txn_id
     where e.account = $1 and t.mode = 'live'`,
    [userAccount(userId, "available")],
  );
  return {
    available: Math.max(0, available),
    pending: Math.max(0, pending),
    lifetime,
    testFunds: (live[0]?.n ?? 0) === 0,
    testOnly: true,
  };
}
