import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

/**
 * File uploads.
 * - Production: Supabase Storage. `product-images` is public; `cliq-proofs` is private.
 * - Development: .data/uploads/<bucket>/<key>, served by /media/... (public bucket only).
 */
export type Bucket = "product-images" | "cliq-proofs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = url && serviceKey ? createClient(url, serviceKey, { auth: { persistSession: false } }) : null;
export const LOCAL_UPLOADS = path.join(process.cwd(), ".data", "uploads");

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/heic": "heic", "image/avif": "avif" };
export const IMAGE_TYPES = Object.keys(EXT);

/** Stores a file and returns its reference: a public URL for product images, a storage key for proofs. */
export async function uploadFile(bucket: Bucket, file: File): Promise<string> {
  const ext = EXT[file.type];
  if (!ext) throw new Error("UNSUPPORTED_TYPE");
  const key = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  if (supabase) {
    const { error } = await supabase.storage.from(bucket).upload(key, file, { contentType: file.type });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    return bucket === "product-images" ? supabase.storage.from(bucket).getPublicUrl(key).data.publicUrl : key;
  }
  if (process.env.VERCEL) throw new Error("Uploads need Supabase Storage in production.");
  const dest = path.join(LOCAL_UPLOADS, bucket, key);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, Buffer.from(await file.arrayBuffer()));
  return bucket === "product-images" ? `/media/${key}` : key;
}

/** A short-lived link to a private file (admin only). */
export async function privateFileUrl(bucket: Bucket, key: string): Promise<string | null> {
  if (supabase) {
    const { data } = await supabase.storage.from(bucket).createSignedUrl(key, 600);
    return data?.signedUrl ?? null;
  }
  return `/admin/files/${bucket}/${key}`;
}

export async function readLocalFile(bucket: Bucket, key: string) {
  const safe = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
  const full = path.join(LOCAL_UPLOADS, bucket, safe);
  if (!full.startsWith(path.join(LOCAL_UPLOADS, bucket))) return null;
  try {
    return { body: await readFile(full), type: Object.entries(EXT).find(([, e]) => full.endsWith(`.${e}`))?.[0] ?? "application/octet-stream" };
  } catch {
    return null;
  }
}
