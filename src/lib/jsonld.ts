import type { Locale } from "@/i18n/routing";
import { site } from "@/lib/site";

/** Organization: logo, Instagram, WhatsApp customer service (brief §10, §5.11). */
/** `arabicName` is the brand in Arabic script (meta.siteName), so Arabic searches match it. */
export function organizationLd(whatsapp: string, arabicName: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site.url}/#organization`,
    name: "Humongous",
    alternateName: arabicName,
    url: site.url,
    logo: `${site.url}/brand/hippo-on-purple.png`,
    email: site.email,
    sameAs: [site.instagramUrl],
    slogan: "Small steps, bigger goals.",
    address: { "@type": "PostalAddress", addressCountry: "JO" },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: `+${whatsapp}`,
      url: `https://wa.me/${whatsapp}`,
      email: site.email,
      areaServed: "JO",
      availableLanguage: ["English", "Arabic"],
    },
  };
}

export function websiteLd(locale: Locale, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/${locale}#website`,
    name: "Humongous",
    url: `${site.url}/${locale}`,
    inLanguage: locale,
    description,
    publisher: { "@id": `${site.url}/#organization` },
  };
}

/** Breadcrumbs from the homepage down; paths are without the locale prefix. */
export function breadcrumbLd(locale: Locale, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: `${site.url}/${locale}${it.path}`,
    })),
  };
}
