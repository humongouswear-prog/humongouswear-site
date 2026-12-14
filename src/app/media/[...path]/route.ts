import { readLocalFile } from "@/lib/storage";

/** Development only: serves product images uploaded to .data/uploads. Production uses Supabase Storage URLs. */
export async function GET(_req: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path } = await ctx.params;
  const file = await readLocalFile("product-images", path.join("/"));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.body), {
    headers: { "Content-Type": file.type, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
