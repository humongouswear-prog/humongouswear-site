import type { Metadata } from "next";
import type { Locale } from "@/i18n/routing";
import { site } from "@/lib/site";

/**
 * Per-page metadata in one place (brief §10): canonical, hreflang en/ar + x-default, Open Graph and
 * Twitter. `path` is the route without the locale, e.g. "/shop" or "" for the homepage.
 * A page-level `openGraph` drops the share image inherited from `[locale]/opengraph-image`, so it is
 * named here explicitly. Pages with their own `opengraph-image` file (products) pass `ownImage`,
 * since an explicit image would override their file.
 */
export function pageMeta({
  locale,
  path,
  title,
  description,
  noindex,
  type = "website",
  ownImage,
}: {
  locale: Locale;
  path: string;
  title?: string;
  description?: string;
  noindex?: boolean;
  type?: "website" | "article";
  ownImage?: boolean;
}): Metadata {
  const url = `/${locale}${path}`;
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    alternates: {
      canonical: url,
      languages: { en: `/en${path}`, ar: `/ar${path}`, "x-default": `/en${path}` },
    },
    openGraph: {
      type,
      siteName: "Humongous",
      locale: locale === "ar" ? "ar_JO" : "en_JO",
      alternateLocale: locale === "ar" ? "en_JO" : "ar_JO",
      url,
      ...(title ? { title: `${title} | Humongous` } : {}),
      ...(description ? { description } : {}),
      ...(ownImage
        ? {}
        : { images: [{ url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: "Humongous: the purple hippo surfacing above a waterline" }] }),
    },
    twitter: { card: "summary_large_image" },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** Absolute URL for JSON-LD and feeds; uploads in development are served from a relative /media path. */
export const absoluteUrl = (u: string) => (u.startsWith("http") ? u : `${site.url}${u.startsWith("/") ? "" : "/"}${u}`);

/** Safe inline JSON-LD (escapes "<" so a product name can never close the script tag). */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
