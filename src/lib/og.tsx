import "server-only";
import { HIPPO_VIEWBOX, WORDMARK_VIEWBOX, hippoDetails, hippoFills, hippoLine, wordmarkPaths } from "@/components/brand/paths";
import { readLocalFile } from "@/lib/storage";

/*
 * Shared pieces for the Open Graph images (next/og, 1200×630). Colours are literal hex because the
 * image renderer has no CSS variables.
 */
export const OG = { ink: "#000000", paper: "#ffffff", hippo: "#8f5197", mist: "#eeebf3", stone: "#706d6e" };
export const OG_SIZE = { width: 1200, height: 630 };

const [, , hippoW, hippoH] = HIPPO_VIEWBOX.split(" ").map(Number) as [number, number, number, number];
const [, , wordW, wordH] = WORDMARK_VIEWBOX.split(" ").map(Number) as [number, number, number, number];

/** The purple hippo; its flat base sits on the bottom edge, so it rests on a waterline below it. */
export function OgHippo({ height }: { height: number }) {
  return (
    <svg width={(height * hippoW) / hippoH} height={height} viewBox={HIPPO_VIEWBOX}>
      {hippoFills.map((d, i) => (
        <path key={`f${i}`} d={d} fill={OG.hippo} />
      ))}
      <path d={hippoLine} fill={OG.ink} />
      {hippoDetails.map((d, i) => (
        <path key={`d${i}`} d={d} fill={OG.ink} />
      ))}
    </svg>
  );
}

/** The wordmark from its paths: never retyped in a font (brief §2). */
export function OgWordmark({ width }: { width: number }) {
  return (
    <svg width={width} height={(width * wordH) / wordW} viewBox={WORDMARK_VIEWBOX}>
      {wordmarkPaths.map((d, i) => (
        <path key={i} d={d} fill={OG.ink} />
      ))}
    </svg>
  );
}

const fontCache = new Map<string, ArrayBuffer>();

/**
 * Readex Pro (the site's typeface) at one weight, the complete font: per-text subsets break Arabic
 * word spacing. Google Fonts returns TrueType here, which the renderer needs (no WOFF2). Null if offline.
 */
export async function loadReadex(weight: 200 | 400): Promise<ArrayBuffer | null> {
  const key = String(weight);
  const hit = fontCache.get(key);
  if (hit) return hit;
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Readex+Pro:wght@${weight}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const data = await (await fetch(url)).arrayBuffer();
    fontCache.set(key, data);
    return data;
  } catch {
    return null;
  }
}

export async function ogFonts() {
  const [light, regular] = await Promise.all([loadReadex(200), loadReadex(400)]);
  return [
    ...(light ? [{ name: "Readex", data: light, weight: 200 as const, style: "normal" as const }] : []),
    ...(regular ? [{ name: "Readex", data: regular, weight: 400 as const, style: "normal" as const }] : []),
  ];
}

/** A product photo as a JPEG data URL sized for the card (the renderer can't decode WebP). */
export async function ogPhoto(url: string, width: number, height: number): Promise<string | null> {
  try {
    let bytes: Buffer | null = null;
    if (url.startsWith("/media/")) bytes = (await readLocalFile("product-images", url.slice("/media/".length)))?.body ?? null;
    else if (url.startsWith("http")) bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
    if (!bytes) return null;
    const sharp = (await import("sharp")).default;
    const jpeg = await sharp(bytes).resize(width * 2, height * 2, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Text in either language. Latin text goes through the image renderer as normal text. Arabic is
 * shaped with HarfBuzz (the engine browsers use) and drawn as glyph outlines, because the renderer
 * measures Arabic words wider than it draws them and the word spacing comes out uneven.
 */
export async function ogText(text: string, { rtl, size, weight = 200, color = OG.ink }: { rtl: boolean; size: number; weight?: 200 | 400; color?: string }) {
  const style = { fontFamily: "Readex", fontSize: size, fontWeight: weight, color, lineHeight: 1.15 };
  const data = rtl ? await loadReadex(weight) : null;
  if (!rtl || !data) return <div style={{ display: "flex", ...style }}>{text}</div>;

  const hb = await import("harfbuzzjs");
  const face = new hb.Face(new hb.Blob(data));
  const font = new hb.Font(face);
  const buffer = new hb.Buffer();
  buffer.addText(text);
  buffer.guessSegmentProperties();
  hb.shape(font, buffer);
  const upem = face.upem;
  const ascent = upem * 1.05;
  const height = upem * 1.5;
  let x = 0;
  const glyphs: { d: string; x: number; y: number }[] = [];
  const positions = buffer.getGlyphPositions();
  // HarfBuzz returns right-to-left runs in visual (left-to-right) order, so advance x as drawn.
  buffer.getGlyphInfos().forEach((g, i) => {
    const p = positions[i]!;
    const d = font.glyphToPath(g.codepoint);
    if (d) glyphs.push({ d, x: x + p.xOffset, y: ascent - p.yOffset });
    x += p.xAdvance;
  });
  const scale = size / upem;
  return (
    <svg width={Math.ceil(x * scale)} height={Math.ceil(height * scale)} viewBox={`0 0 ${x} ${height}`}>
      {glyphs.map((g, i) => (
        <path key={i} d={g.d} fill={color} transform={`translate(${g.x} ${g.y}) scale(1 -1)`} />
      ))}
    </svg>
  );
}
