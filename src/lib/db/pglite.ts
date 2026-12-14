import { readFileSync, readdirSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import type { Db, Params } from "./types";

const MIGRATIONS = path.join(process.cwd(), "supabase", "migrations");

// Supabase provides these; PGlite needs stand-ins so the migrations run unchanged.
const SUPABASE_STUBS = `
  create schema if not exists auth;
  create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
`;

/** Applies every migration once, in file order. Storage migrations are Supabase-only and skipped. */
export async function migrate(pg: PGlite) {
  await pg.exec(SUPABASE_STUBS);
  await pg.exec("create table if not exists public._migrations (name text primary key, ran_at timestamptz default now())");
  // Supabase exposes the public schema over its API: RLS with no policies keeps this table private.
  await pg.exec("alter table public._migrations enable row level security");
  const done = new Set((await pg.query<{ name: string }>("select name from public._migrations")).rows.map((r) => r.name));
  const files = readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql") && !f.includes("storage")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    await pg.transaction(async (tx) => {
      await tx.exec(readFileSync(path.join(MIGRATIONS, f), "utf8"));
      await tx.query("insert into public._migrations (name) values ($1)", [f]);
    });
  }
}

function wrap(q: PGlite | Transaction, pg: PGlite): Db {
  return {
    kind: "pglite",
    async query<T>(text: string, params: Params = []) {
      return (await q.query<T>(text, params)).rows;
    },
    async tx<T>(fn: (inner: Db) => Promise<T>) {
      // Nested call inside a transaction: reuse it.
      if (q !== pg) return fn(wrap(q, pg));
      return pg.transaction((t) => fn(wrap(t, pg)));
    },
  };
}

/**
 * PGlite is single-process: a second process opening the same folder corrupts it.
 * A pid lock file makes any second process fail loudly instead.
 */
function takeLock(dataDir: string) {
  const lock = `${dataDir}.lock`;
  try {
    const pid = Number(readFileSync(lock, "utf8"));
    if (pid && pid !== process.pid) {
      try {
        process.kill(pid, 0); // still running?
        throw new Error(
          `The local database (${dataDir}) is already open in process ${pid}. Stop the other dev server first.`,
        );
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ESRCH") throw e; // stale lock from a crashed process
      }
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  writeFileSync(lock, String(process.pid));
  return lock;
}

export async function createPgliteDb(dataDir?: string): Promise<{ db: Db; pg: PGlite }> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { pgcrypto } = await import("@electric-sql/pglite/contrib/pgcrypto");
  const lock = dataDir ? takeLock(dataDir) : null;
  const pg = await PGlite.create({ dataDir, extensions: { pgcrypto } });
  if (lock) {
    // Close cleanly when the dev server stops so the files are never left half-written.
    const close = () => {
      pg.close().finally(() => {
        try {
          unlinkSync(lock);
        } catch {}
        process.exit(0);
      });
    };
    process.once("SIGINT", close);
    process.once("SIGTERM", close);
  }
  await migrate(pg);
  return { db: wrap(pg, pg), pg };
}
