import "server-only";
import sharp from "sharp";

/**
 * Normalises an upload: applies the camera's rotation, caps the long edge (brief: max 2400px),
 * strips location metadata and saves as high-quality WebP. next/image serves AVIF/WebP sizes from it.
 */
export async function processImage(file: File, maxEdge: number): Promise<File> {
  const input = Buffer.from(await file.arrayBuffer());
  const out = await sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer();
  return new File([new Uint8Array(out)], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
}
