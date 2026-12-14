import { refreshInstagramToken } from "@/lib/instagram";

/**
 * Weekly (vercel.json) refresh of the Instagram token, so it never reaches its 60-day expiry.
 * Vercel sends `Authorization: Bearer $CRON_SECRET`; without CRON_SECRET set, the route stays shut.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await refreshInstagramToken();
  if (!result.ok) console.error(`[instagram] token refresh failed: ${result.error}`);
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
