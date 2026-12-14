#!/usr/bin/env node
/**
 * Applies supabase/migrations/*.sql to the production database, once each, in file order.
 * The same bookkeeping table (public._migrations) as the local database, so both stay in step.
 *
 *   npm run db:migrate            apply what's missing
 *   npm run db:migrate -- --status  list applied and pending, change nothing
 *
 * Reads MIGRATE_DATABASE_URL, else DATABASE_URL (from the environment or .env.local).
 * Prefer Supabase's "Session pooler" or direct URL for this: long scripts are safer outside the
 * transaction pooler.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.MIGRATE_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL (or MIGRATE_DATABASE_URL) first. See docs/LAUNCH.md.");
  process.exit(1);
}
const statusOnly = process.argv.includes("--status");
const dir = path.join(process.cwd(), "supabase", "migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {} });
try {
  await sql`create table if not exists public._migrations (name text primary key, ran_at timestamptz default now())`;
  await sql`alter table public._migrations enable row level security`;
  const done = new Set((await sql`select name from public._migrations`).map((r) => r.name));

  // A database set up by pasting the files into the SQL editor has the tables but no bookkeeping.
  if (done.size === 0) {
    const [{ exists }] = await sql`select to_regclass('public.products') is not null as exists`;
    if (exists) {
      console.error(
        "The tables already exist but no migrations are recorded (they were probably run in the SQL editor).\n" +
          "Record them without re-running:  insert into public._migrations (name) values ('0001_schema.sql'), ...;\n" +
          "for each file already applied, then run this again.",
      );
      process.exit(1);
    }
  }

  for (const f of files) {
    if (done.has(f)) {
      console.log(`  applied  ${f}`);
      continue;
    }
    if (statusOnly) {
      console.log(`  pending  ${f}`);
      continue;
    }
    process.stdout.write(`  running  ${f} … `);
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(path.join(dir, f), "utf8"));
      await tx`insert into public._migrations (name) values (${f})`;
    });
    console.log("done");
  }
  console.log(statusOnly ? "Status only: nothing changed." : "Database is up to date.");
} catch (e) {
  console.error(`\nMigration failed, nothing from the failing file was kept: ${e.message}`);
  process.exitCode = 1;
} finally {
  await sql.end();
}
