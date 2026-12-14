import { getAdminEmail } from "@/lib/admin/auth";
import { readLocalFile, type Bucket } from "@/lib/storage";

/** Development only: private uploads (CliQ screenshots), for signed-in admins. */
export async function GET(_req: Request, ctx: RouteContext<"/admin/files/[bucket]/[...path]">) {
  if (!(await getAdminEmail())) return new Response("Not found", { status: 404 });
  const { bucket, path } = await ctx.params;
  if (bucket !== "cliq-proofs" && bucket !== "product-images") return new Response("Not found", { status: 404 });
  const file = await readLocalFile(bucket as Bucket, path.join("/"));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.body), { headers: { "Content-Type": file.type, "Cache-Control": "private, no-store" } });
}
