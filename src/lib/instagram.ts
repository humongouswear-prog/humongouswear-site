import "server-only";
import { getDb } from "@/lib/db";
import { getInstagramPosts, type InstagramPost } from "@/lib/data/settings";

/*
 * Instagram API with Instagram Login (brief §5.11). Needs a Business or Creator account and a
 * long-lived token (60 days). The token starts in INSTAGRAM_ACCESS_TOKEN; the weekly cron
 * (/api/cron/instagram-token) refreshes it and keeps the newest one in the `settings` table
 * under `instagram_token`, which the public key can't read (RLS only exposes listed keys).
 * Without a token, or if Instagram fails, the site uses the posts the owner adds in the admin.
 */

const GRAPH = "https://graph.instagram.com";
const TOKEN_KEY = "instagram_token";

type StoredToken = { token: string; expiresAt: string | null };

export type InstagramMedia = {
  id: string;
  caption?: string;
  media_type: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_url?: string;
  thumbnail_url?: string;
  permalink: string;
};

async function storedToken(): Promise<StoredToken | null> {
  try {
    const db = await getDb();
    const [row] = await db.query<{ value: StoredToken }>("select value from settings where key = $1", [TOKEN_KEY]);
    return row?.value?.token ? row.value : null;
  } catch {
    return null;
  }
}

/** The newest token: the one the cron refreshed, else the one in the environment. */
export async function instagramToken(): Promise<string | null> {
  return (await storedToken())?.token ?? process.env.INSTAGRAM_ACCESS_TOKEN ?? null;
}

/** Videos show their cover image; anything without an image is skipped. */
export function mapMedia(items: InstagramMedia[]): InstagramPost[] {
  return items
    .map((m) => ({
      id: m.id,
      permalink: m.permalink,
      imageUrl: (m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url) ?? null,
      caption: m.caption ?? null,
    }))
    .filter((p) => p.imageUrl && p.permalink);
}

/** Latest posts from the API, cached for an hour. Null when not configured or Instagram fails. */
export async function fetchInstagramFeed(limit = 9): Promise<InstagramPost[] | null> {
  const token = await instagramToken();
  if (!token) return null;
  const url = `${GRAPH}/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink&limit=${limit}&access_token=${encodeURIComponent(token)}`;
  try {
    const res = await fetch(url, { next: { revalidate: 3600, tags: ["instagram"] } });
    if (!res.ok) {
      console.error(`[instagram] feed failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
      return null;
    }
    const json = (await res.json()) as { data?: InstagramMedia[] };
    const posts = mapMedia(json.data ?? []).slice(0, limit);
    return posts.length ? posts : null;
  } catch (e) {
    console.error("[instagram] feed failed", e);
    return null;
  }
}

/** What the site shows: the live feed if it works, otherwise the owner's manual list. */
export async function getFeedPosts(): Promise<{ posts: InstagramPost[]; live: boolean }> {
  const live = await fetchInstagramFeed();
  return live ? { posts: live, live: true } : { posts: await getInstagramPosts(), live: false };
}

/**
 * Swaps the token for a fresh 60-day one. Instagram allows this once the token is at least
 * 24 hours old and still valid, so a weekly schedule keeps it alive indefinitely.
 */
export async function refreshInstagramToken(): Promise<{ ok: true; expiresAt: string } | { ok: false; error: string }> {
  const token = await instagramToken();
  if (!token) return { ok: false, error: "No Instagram token configured" };
  const res = await fetch(`${GRAPH}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`, {
    cache: "no-store",
  });
  if (!res.ok) return { ok: false, error: `Instagram refused the refresh: ${res.status} ${(await res.text()).slice(0, 200)}` };
  const json = (await res.json()) as { access_token: string; expires_in: number };
  const expiresAt = new Date(Date.now() + json.expires_in * 1000).toISOString();
  const db = await getDb();
  await db.query(
    "insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value",
    [TOKEN_KEY, JSON.stringify({ token: json.access_token, expiresAt } satisfies StoredToken)],
  );
  return { ok: true, expiresAt };
}
