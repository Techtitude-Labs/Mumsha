import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type Db = LibSQLDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as { libsql?: Client; drizzle?: Db };

function connect(): Db {
  if (globalForDb.drizzle) return globalForDb.drizzle;
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error("TURSO_DATABASE_URL is not set. Copy .env.example to .env.local.");
  }
  globalForDb.libsql = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN || undefined,
  });
  globalForDb.drizzle = drizzle(globalForDb.libsql, { schema });
  return globalForDb.drizzle;
}

// Connect on first use, so importing this module never needs credentials (e.g. during builds).
export const db = new Proxy({} as Db, {
  get(_target, property) {
    const real = connect();
    const value = Reflect.get(real, property, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

function isBusy(error: unknown): boolean {
  for (let e = error as { code?: string; message?: string; cause?: unknown } | undefined; e; ) {
    if (e.code?.startsWith("SQLITE_BUSY") || e.message?.includes("SQLITE_BUSY")) return true;
    e = e.cause as typeof e;
  }
  return false;
}

/** Runs `work` in a write transaction, retrying if another writer holds the lock. */
export async function withTransaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.transaction(work);
    } catch (error) {
      if (attempt >= 8 || !isBusy(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 25 * attempt + Math.random() * 50));
    }
  }
}
