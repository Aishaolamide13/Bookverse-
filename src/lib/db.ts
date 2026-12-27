import path from "node:path";
import { SCHEMA_SQL } from "./schema";

export type Queryable = {
  q<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  tx<T>(fn: (q: Queryable["q"]) => Promise<T>): Promise<T>;
};

const globalForDb = globalThis as unknown as {
  __bvDb?: Promise<Queryable>;
  __bvSchema?: Promise<void>;
};

function normalizeRows(rows: unknown[]): Record<string, unknown>[] {
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row as Record<string, unknown>)) {
      out[key] = value instanceof Date ? value.toISOString() : value;
    }
    return out;
  });
}

async function makeDb(): Promise<Queryable> {
  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    const mod = await import("postgres");
    const sql = mod.default(url, {
      max: 5,
      idle_timeout: 20,
      prepare: false,
      onnotice: () => {},
    });
    return {
      async q<T>(text: string, params: unknown[] = []) {
        const rows = await sql.unsafe(text, params as never[]);
        return normalizeRows(rows) as T[];
      },
      async tx<T>(fn: (q: Queryable["q"]) => Promise<T>) {
        const reserved = await sql.reserve();
        try {
          await reserved.unsafe("begin");
          const run = (async (text: string, params: unknown[] = []) => {
            const rows = await reserved.unsafe(text, params as never[]);
            return normalizeRows(rows);
          }) as Queryable["q"];
          try {
            const result = await fn(run);
            await reserved.unsafe("commit");
            return result;
          } catch (error) {
            await reserved.unsafe("rollback").catch(() => {});
            throw error;
          }
        } finally {
          reserved.release();
        }
      },
    };
  }

  // Local embedded Postgres (PGlite) for development and the preview host.
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DATA_DIR || path.join(process.cwd(), "data", "pglite");
  const pg = new PGlite(dir);
  await pg.waitReady;
  const q = (async <T>(text: string, params: unknown[] = []) => {
    const res = await pg.query(text, params);
    return normalizeRows(res.rows) as T[];
  }) as Queryable["q"];
  return {
    q,
    async tx<T>(fn: (q: Queryable["q"]) => Promise<T>) {
      return pg.transaction(async (tx) => {
        const run = (async <R>(text: string, params: unknown[] = []) => {
          const res = await tx.query(text, params);
          return normalizeRows(res.rows) as R[];
        }) as Queryable["q"];
        return fn(run);
      }) as Promise<T>;
    },
  };
}

export function getDb(): Promise<Queryable> {
  if (!globalForDb.__bvDb) globalForDb.__bvDb = makeDb();
  return globalForDb.__bvDb;
}

async function runSchema() {
  const db = await getDb();
  for (const statement of splitStatements(SCHEMA_SQL)) {
    await db.q(statement);
  }
}

export async function ensureSchema(): Promise<void> {
  if (!globalForDb.__bvSchema) {
    globalForDb.__bvSchema = runSchema().catch((error) => {
      globalForDb.__bvSchema = undefined;
      throw error;
    });
  }
  return globalForDb.__bvSchema;
}

/** Split SQL on semicolons that are not inside single/double quotes or line comments. */
export function splitStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = "";
  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (inLineComment) {
      current += ch;
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (!inSingle && !inDouble && ch === "-" && next === "-") {
      inLineComment = true;
      current += ch;
      continue;
    }
    if (!inDouble && ch === "'" && sql[i - 1] !== "\\") inSingle = !inSingle;
    if (!inSingle && ch === '"') inDouble = !inDouble;
    if (ch === ";" && !inSingle && !inDouble) {
      const trimmed = current.trim();
      if (trimmed) statements.push(trimmed);
      current = "";
      continue;
    }
    current += ch;
  }
  const trimmed = current.trim();
  if (trimmed) statements.push(trimmed);
  return statements;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  await ensureSchema();
  const db = await getDb();
  return db.q<T>(text, params);
}

/** Run a set of statements in one transaction. */
export async function transaction<T>(fn: (q: Queryable["q"]) => Promise<T>): Promise<T> {
  await ensureSchema();
  const db = await getDb();
  return db.tx(fn);
}

export const newId = () => crypto.randomUUID();
