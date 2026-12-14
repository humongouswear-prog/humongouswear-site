import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { OG, OG_SIZE, OgHippo, OgWordmark, ogText, ogFonts } from "@/lib/og";

export const alt = "Humongous: the purple hippo surfacing above a waterline, with the wordmark below";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Site-wide share image: the hippo surfaces on the waterline, the wordmark lies below it. */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const slogan = (await getTranslations({ locale, namespace: "brand" }))("slogan");
  const [fonts, sloganEl] = await Promise.all([ogFonts(), ogText(slogan, { rtl: locale === "ar", size: 44 })]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: OG.paper, padding: "0 96px" }}>
        <div style={{ display: "flex", marginTop: 150, paddingLeft: 40 }}>
          <OgHippo height={150} />
        </div>
        <div style={{ display: "flex", height: 3, background: OG.ink }} />
        <div style={{ display: "flex", marginTop: 40 }}>
          <OgWordmark width={1008} />
        </div>
        <div style={{ display: "flex", marginTop: 36, justifyContent: locale === "ar" ? "flex-end" : "flex-start" }}>
          {sloganEl}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
