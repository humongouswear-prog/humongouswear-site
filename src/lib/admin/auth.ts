import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { getDb } from "@/lib/db";

/**
 * Admin access (brief §9): Supabase magic link, and only emails in the `admins` table get in.
 * On a developer machine without Supabase there is a local sign-in instead, which is switched
 * off whenever Supabase is configured or the site runs on Vercel.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseAuth = Boolean(url && anon);
export const devSignInAllowed = !supabaseAuth && !process.env.VERCEL && process.env.NODE_ENV !== "production";

const DEV_COOKIE = "hum_dev_admin";

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(url!, anon!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* called from a server component: the proxy refreshes the session instead */
        }
      },
    },
  });
}

export async function isAdminEmail(email: string) {
  const db = await getDb();
  const rows = await db.query("select 1 from admins where lower(email) = lower($1)", [email.trim()]);
  return rows.length > 0;
}

export async function firstAdminEmail() {
  const db = await getDb();
  const rows = await db.query<{ email: string }>("select email from admins order by email limit 1");
  return rows[0]?.email ?? null;
}

// ───────── development sign-in (signed cookie) ─────────
function devSecret() {
  const file = path.join(process.cwd(), ".data", "dev-admin-secret");
  try {
    return readFileSync(file, "utf8");
  } catch {
    mkdirSync(path.dirname(file), { recursive: true });
    const s = randomBytes(32).toString("hex");
    writeFileSync(file, s, { mode: 0o600 });
    return s;
  }
}
const sign = (v: string) => createHmac("sha256", devSecret()).update(v).digest("hex");

export async function startDevSession(email: string) {
  if (!devSignInAllowed) throw new Error("Development sign-in is disabled.");
  (await cookies()).set(DEV_COOKIE, `${email}.${sign(email)}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 7,
  });
}

async function devSessionEmail(): Promise<string | null> {
  const raw = (await cookies()).get(DEV_COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  const email = raw.slice(0, i);
  const mac = Buffer.from(raw.slice(i + 1), "hex");
  const want = Buffer.from(sign(email), "hex");
  return mac.length === want.length && timingSafeEqual(mac, want) ? email : null;
}

// ───────── public API ─────────
export async function getAdminEmail(): Promise<string | null> {
  let email: string | null = null;
  if (supabaseAuth) {
    const { data } = await (await supabaseServer()).auth.getUser();
    email = data.user?.email ?? null;
  } else if (devSignInAllowed) {
    email = await devSessionEmail();
  }
  if (!email) return null;
  return (await isAdminEmail(email)) ? email : null;
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(): Promise<string> {
  const email = await getAdminEmail();
  if (!email) redirect("/admin/login");
  return email;
}

export async function endSession() {
  if (supabaseAuth) await (await supabaseServer()).auth.signOut();
  (await cookies()).delete({ name: DEV_COOKIE, path: "/admin" });
}
