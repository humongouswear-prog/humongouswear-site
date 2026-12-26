#!/usr/bin/env node
/**
 * Pre-launch check: environment variables, database and Supabase, before deploying.
 * Reads the environment, plus .env.local if present. Changes nothing.
 *
 *   npm run preflight
 *
 * ✓ ready   ⚠ works, but something is off or missing   ✗ must be fixed before launch
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const env = process.env;
let failed = 0;
let warned = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const warn = (m) => (warned++, console.log(`  ⚠ ${m}`));
const fail = (m) => (failed++, console.log(`  ✗ ${m}`));
const section = (m) => console.log(`\n${m}`);

section("Settings");
const site = env.NEXT_PUBLIC_SITE_URL ?? "";
if (!site) fail("NEXT_PUBLIC_SITE_URL is empty. Set it to the live address, e.g. https://humongouswear.com");
else if (/localhost|127\.0\.0\.1/.test(site)) fail(`NEXT_PUBLIC_SITE_URL is ${site}. Set it to the live address.`);
else if (!site.startsWith("https://")) fail("NEXT_PUBLIC_SITE_URL must start with https://");
else if (site.endsWith("/")) fail("NEXT_PUBLIC_SITE_URL must not end with a slash");
else ok(`Site address: ${site}`);

const dbUrl = env.DATABASE_URL ?? "";
if (!dbUrl) fail("DATABASE_URL is empty. Without it the live site refuses to start.");
else if (!/:6543\//.test(dbUrl)) warn("DATABASE_URL is not the transaction pooler (port 6543). On Vercel, use the pooler URL.");
else ok("DATABASE_URL uses the transaction pooler");

const sbUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || "";
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY || env.SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || "";
const service = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY || "";
if (!sbUrl || !anon || !service) {
  fail("Supabase URL and keys are incomplete. Admin sign-in and image uploads need all three.");
} else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(sbUrl)) {
  warn(`NEXT_PUBLIC_SUPABASE_URL looks unusual: ${sbUrl}`);
} else ok("Supabase URL and keys are set");

if (!env.RESEND_API_KEY) warn("RESEND_API_KEY is empty: order and contact emails will only be logged, not sent.");
else if (!env.RESEND_API_KEY.startsWith("re_")) warn("RESEND_API_KEY doesn't look like a Resend key (they start with re_).");
else ok(`Order emails go to ${env.OWNER_EMAIL || "Humongous.wear@gmail.com"}`);

if (env.INSTAGRAM_ACCESS_TOKEN) {
  if (!env.CRON_SECRET || env.CRON_SECRET.length < 16)
    fail("INSTAGRAM_ACCESS_TOKEN is set but CRON_SECRET is missing or short (16+ characters): the token would expire in 60 days.");
  else ok("Instagram feed token and refresh secret are set");
} else warn("No INSTAGRAM_ACCESS_TOKEN: the homepage uses the posts added in the admin (fine for launch).");

section("Database");
if (dbUrl) {
  const sql = postgres(dbUrl, { prepare: false, max: 1, connect_timeout: 10, onnotice: () => {} });
  try {
    await sql`select 1`;
    ok("Connected");

    const files = readdirSync(path.join(process.cwd(), "supabase", "migrations")).filter((f) => f.endsWith(".sql"));
    const [{ has }] = await sql`select to_regclass('public._migrations') is not null as has`;
    const applied = has ? new Set((await sql`select name from public._migrations`).map((r) => r.name)) : new Set();
    const missing = files.filter((f) => !applied.has(f));
    if (missing.length) fail(`Migrations not applied: ${missing.join(", ")}. Run npm run db:migrate`);
    else ok(`All ${files.length} migrations applied`);

    const [{ fn }] = await sql`select to_regprocedure('public.place_order(jsonb, jsonb)') is not null as fn`;
    fn ? ok("Order function place_order exists") : fail("place_order is missing: orders can't be placed");

    const open = await sql`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`;
    open.length
      ? fail(`Row level security is off for: ${open.map((r) => r.tablename).join(", ")} (readable with the public key)`)
      : ok("Row level security is on for every table");

    const admins = await sql`select email from public.admins`;
    admins.length ? ok(`Admins: ${admins.map((r) => r.email).join(", ")}`) : fail("No admins: nobody can sign in to /admin");

    const [{ n: products }] = await sql`select count(*)::int as n from public.products where is_active`;
    products ? ok(`${products} active product(s)`) : warn("No active products: the shop will look empty");

    const [{ n: photos }] = await sql`select count(*)::int as n from public.product_images`;
    photos ? ok(`${photos} product photo(s)`) : warn("No product photos yet: products show labelled placeholders");

    try {
      const buckets = (await sql`select id, public from storage.buckets`).map((r) => `${r.id}:${r.public ? "public" : "private"}`);
      for (const [id, want] of [["product-images", "public"], ["cliq-proofs", "private"]]) {
        buckets.includes(`${id}:${want}`) ? ok(`Storage bucket ${id} (${want})`) : fail(`Storage bucket ${id} missing or not ${want}`);
      }
    } catch {
      fail("Can't read storage buckets: is this a Supabase database?");
    }
  } catch (e) {
    fail(`Database check failed: ${e.message}`);
  } finally {
    await sql.end();
  }
} else warn("Skipped: no DATABASE_URL");

section("Supabase sign-in");
if (sbUrl && anon) {
  try {
    const res = await fetch(`${sbUrl}/auth/v1/settings`, { headers: { apikey: anon } });
    if (!res.ok) fail(`Supabase auth answered ${res.status}: check the URL and anon key`);
    else {
      const s = await res.json();
      s.external?.email ? ok("Email sign-in is enabled") : fail("Email sign-in is disabled in Supabase → Authentication → Providers");
      warn(`Make sure ${site || "<site>"}/admin/auth/callback is in Supabase → Authentication → URL configuration → Redirect URLs`);
    }
  } catch (e) {
    fail(`Can't reach Supabase: ${e.message}`);
  }
} else warn("Skipped: Supabase URL or anon key missing");

console.log(`\n${failed ? `✗ ${failed} to fix` : "✓ Ready"}${warned ? `, ⚠ ${warned} to review` : ""}\n`);
process.exit(failed ? 1 : 0);
