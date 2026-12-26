/**
 * Supabase settings, read in one place for sign-in, the /admin proxy and photo storage.
 * Accepts the older names (anon, service_role) and the newer ones (publishable, secret), and
 * tidies common paste mistakes. No secrets are ever returned in `problems`: only setting names.
 */
type Env = Record<string, string | undefined>;

/** Trims spaces and the quotes people copy along with a value. */
const clean = (v: string | undefined) => (v ?? "").trim().replace(/^(["'])(.*)\1$/, "$2").trim();
const first = (...values: (string | undefined)[]) => values.map(clean).find(Boolean) ?? "";

/** The project address only: adds a missing https:// and drops any path. "" if it isn't an address. */
function projectUrl(raw: string) {
  if (!raw) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return u.hostname.includes(".") || u.hostname === "localhost" ? u.origin : "";
  } catch {
    return "";
  }
}

/** Old-style keys are JWTs that carry their role. */
function isSecretKey(key: string) {
  if (key.startsWith("sb_secret_")) return true;
  try {
    return JSON.parse(atob((key.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role";
  } catch {
    return false;
  }
}

export type SupabaseProblem = "url" | "publicKey" | "secretAsPublic";

export function readSupabaseEnv(env: Env) {
  const url = projectUrl(first(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_URL));
  const givenKey = first(
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    env.SUPABASE_ANON_KEY,
    env.SUPABASE_PUBLISHABLE_KEY,
  );
  // The secret key bypasses every database rule: never use it where the public one belongs.
  const secretAsPublic = isSecretKey(givenKey);
  const publicKey = secretAsPublic ? "" : givenKey;
  const secretKey = first(env.SUPABASE_SERVICE_ROLE_KEY, env.SUPABASE_SECRET_KEY);
  const problems: SupabaseProblem[] = [];
  if (!url) problems.push("url");
  if (secretAsPublic) problems.push("secretAsPublic");
  else if (!publicKey) problems.push("publicKey");
  return { url, publicKey, secretKey, problems };
}

// Each name is written out in full: Next.js fills NEXT_PUBLIC_ values in at build time by exact name.
export const supabaseEnv = readSupabaseEnv({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_URL: process.env.SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
});
