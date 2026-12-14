import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Db, Params } from "./types";

export type { Db } from "./types";

/**
 * One database for the whole site.
 * - Production: Supabase Postgres via DATABASE_URL (use the transaction pooler URL on Vercel).
 * - Development: PGlite (real Postgres compiled to WASM) in .data/pglite, built from the same
 *   migrations, so local behaviour matches production. Delete .data/ to reset it.
 * - During `next build` without DATABASE_URL each worker uses a throwaway in-memory copy.
 * - Temporary preview (PREVIEW_WITHOUT_DATABASE=1 on Vercel, no DATABASE_URL): each server
 *   instance builds the same throwaway in-memory copy from the migrations, so the shop can be
 *   browsed before Supabase exists. Nothing is saved: orders and messages are refused (previewMode).
 */
const g = globalThis as unknown as { __humDb?: Promise<Db> };

function postgresDb(url: string): Promise<Db> {
  return import("postgres").then(({ default: postgres }) => {
    const sql = postgres(url, { prepare: false, max: 5, idle_timeout: 20 });
    type Runner = { unsafe: (q: string, p?: never[]) => Promise<unknown> };
    const wrap = (s: Runner, inTx: boolean): Db => ({
      kind: "postgres",
      async query<T>(text: string, params: Params = []) {
        return (await s.unsafe(text, params as never[])) as unknown as T[];
      },
      async tx<T>(fn: (q: Db) => Promise<T>) {
        if (inTx) return fn(wrap(s, true));
        return (await sql.begin((t) => fn(wrap(t as unknown as Runner, true)))) as T;
      },
    });
    return wrap(sql, false);
  });
}

export function getDb(): Promise<Db> {
  if (g.__humDb) return g.__humDb;
  const url = process.env.DATABASE_URL;
  if (url) {
    g.__humDb = postgresDb(url);
  } else {
    if (process.env.VERCEL && !previewMode()) {
      throw new Error(
        "DATABASE_URL is not set. Connect Supabase first (see docs/SUPABASE.md), or set PREVIEW_WITHOUT_DATABASE=1 for a browse-only preview.",
      );
    }
    const building = process.env.NEXT_PHASE === "phase-production-build";
    const dir = building || previewMode() ? undefined : path.join(process.cwd(), ".data", "pglite");
    if (dir) mkdirSync(dir, { recursive: true });
    g.__humDb = import("./pglite").then((m) => m.createPgliteDb(dir)).then((r) => r.db);
  }
  g.__humDb.catch(() => (g.__humDb = undefined));
  return g.__humDb;
}

export const usingLocalDb = () => !process.env.DATABASE_URL;

/** Browse-only preview on Vercel before Supabase is connected: nothing can be saved. */
export const previewMode = () => !process.env.DATABASE_URL && !!process.env.VERCEL && process.env.PREVIEW_WITHOUT_DATABASE === "1";
