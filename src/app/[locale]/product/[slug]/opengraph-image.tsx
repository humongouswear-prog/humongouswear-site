import { ImageResponse } from "next/og";
import type { Locale } from "@/i18n/routing";
import { colorStock, getProduct } from "@/lib/data/catalog";
import { OG, OG_SIZE, OgHippo, OgWordmark, ogFonts, ogPhoto, ogText } from "@/lib/og";

export const alt = "Humongous product";
export const size = OG_SIZE;
export const contentType = "image/png";

const PHOTO = { width: 504, height: 630 }; // 4:5, the product photo ratio

/** Product share card: the photo, the hippo surfacing on the waterline, the name and the price. */
export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const locale = l as Locale;
  const rtl = locale === "ar";
  const product = await getProduct(slug);
  const fonts = await ogFonts();
  if (!product) {
    return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", background: OG.paper }} />, { ...size, fonts });
  }

  const colour = product.colors.find((c) => colorStock(product, c.slug) > 0) ?? product.colors[0]!;
  const photoUrl = colour.images[0]?.url ?? product.colors.flatMap((c) => c.images)[0]?.url;
  const amount = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(product.priceJod);

  const [photo, name, colourName, currency] = await Promise.all([
    photoUrl ? ogPhoto(photoUrl, PHOTO.width, PHOTO.height) : null,
    ogText(product.name[locale], { rtl, size: 60 }),
    ogText(colour.name[locale], { rtl, size: 30, color: OG.stone }),
    ogText(rtl ? "د.أ" : "JOD", { rtl, size: 40, weight: 400 }),
  ]);
  const align = rtl ? "flex-end" : "flex-start";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: rtl ? "row-reverse" : "row", background: OG.paper, fontFamily: "Readex" }}>
        <div style={{ display: "flex", width: PHOTO.width, height: PHOTO.height, background: OG.mist, alignItems: "flex-end", justifyContent: "center" }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} width={PHOTO.width} height={PHOTO.height} alt="" style={{ objectFit: "cover" }} />
          ) : (
            <svg width={360} height={450} viewBox="0 0 400 500">
              <path
                d="M128 52h34q38 46 76 0h34c2 92 12 160 40 206l-8 200q-104 14-208 0l-8-200c28-46 38-114 40-206Z"
                fill={colour.hex}
                stroke="#000"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path d="M162 52q38 58 76 0" fill="none" stroke="#000" strokeWidth="3" />
            </svg>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "0 72px", alignItems: align }}>
          <div style={{ display: "flex", marginTop: 104, width: "100%", justifyContent: rtl ? "flex-start" : "flex-end", padding: "0 24px" }}>
            <OgHippo height={84} />
          </div>
          <div style={{ display: "flex", width: "100%", height: 3, background: OG.ink }} />
          <div style={{ display: "flex", marginTop: 40 }}>{name}</div>
          <div style={{ display: "flex", marginTop: 12 }}>{colourName}</div>
          <div style={{ display: "flex", flexDirection: rtl ? "row-reverse" : "row", alignItems: "center", gap: 14, marginTop: 36, fontSize: 40, fontWeight: 400 }}>
            <span>{amount}</span>
            {currency}
          </div>
          <div style={{ display: "flex", marginTop: "auto", marginBottom: 56 }}>
            <OgWordmark width={240} />
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
