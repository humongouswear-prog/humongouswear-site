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

const building = () => process.env.NEXT_PHASE === "phase-production-build";

/** How long one read may take during `next build` before it is tried again on a new connection. */
const BUILD_READ_TIMEOUT_MS = 10_000;

function postgresDb(url: string): Promise<Db> {
  return import("postgres").then(({ default: postgres }) => {
    // max_pipeline 1: one query at a time per connection. Supabase's transaction pooler can lose
    // the replies to queries sent down a busy connection, which left pages waiting forever.
    const connect = () => postgres(url, { prepare: false, max: building() ? 2 : 5, max_pipeline: 1, idle_timeout: 20 });
    let sql = connect();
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
    const db = wrap(sql, false);
    if (!building()) return db;

    // The build only reads, so a stalled query is safe to repeat. Never done for live traffic,
    // where a repeated statement could place an order twice.
    return {
      ...db,
      async query<T>(text: string, params: Params = []) {
        for (let attempt = 1; ; attempt++) {
          const client = sql;
          let timer: ReturnType<typeof setTimeout> | undefined;
          const stalled = new Promise<"stalled">((resolve) => {
            timer = setTimeout(() => resolve("stalled"), BUILD_READ_TIMEOUT_MS);
          });
          const read = wrap(client, false).query<T>(text, params);
          read.catch(() => {}); // a late failure of an abandoned read is not an error
          const result = await Promise.race([read, stalled]).finally(() => clearTimeout(timer));
          if (result !== "stalled") return result;
          if (attempt === 3) throw new Error("The database did not answer during the build. Check that DATABASE_URL is the Supabase transaction pooler URL (port 6543).");
          if (sql === client) sql = connect();
        }
      },
    };
  });
}

/**
 * Every page reads the same settings, menu and products. During `next build` each distinct read
 * runs once per worker and is shared by all routes and both languages, instead of once per page.
 */
function readOncePerBuild(db: Db): Db {
  const reads = new Map<string, Promise<unknown[]>>();
  return {
    ...db,
    query<T>(text: string, params: Params = []) {
      const key = JSON.stringify([text, params]);
      let read = reads.get(key);
      if (!read) {
        read = db.query(text, params);
        reads.set(key, read);
        read.catch(() => reads.delete(key)); // let Next.js's own retry ask again
      }
      return read.then((rows) => structuredClone(rows)) as Promise<T[]>;
    },
  };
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
    const dir = building() || previewMode() ? undefined : path.join(process.cwd(), ".data", "pglite");
    if (dir) mkdirSync(dir, { recursive: true });
    g.__humDb = import("./pglite").then((m) => m.createPgliteDb(dir)).then((r) => r.db);
  }
  if (building()) g.__humDb = g.__humDb.then(readOncePerBuild);
  g.__humDb.catch(() => (g.__humDb = undefined));
  return g.__humDb;
}

export const usingLocalDb = () => !process.env.DATABASE_URL;

/** Browse-only preview on Vercel before Supabase is connected: nothing can be saved. */
export const previewMode = () => !process.env.DATABASE_URL && !!process.env.VERCEL && process.env.PREVIEW_WITHOUT_DATABASE === "1";
