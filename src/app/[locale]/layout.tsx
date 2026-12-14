import type { Metadata, Viewport } from "next";
import { Readex_Pro } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { site } from "@/lib/site";
import { getShopCategories } from "@/lib/data/catalog";
import { BagProvider } from "@/components/bag/BagProvider";
import { SiteSettingsProvider } from "@/components/SiteSettings";
import { getSettings } from "@/lib/data/settings";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { LocaleSuggest } from "@/components/layout/LocaleSuggest";
import { WhatsAppFab } from "@/components/layout/WhatsAppFab";
import { JsonLd } from "@/lib/seo";
import { organizationLd, websiteLd } from "@/lib/jsonld";
import "../globals.css";

const readex = Readex_Pro({
  subsets: ["latin", "arabic"],
  weight: "variable",
  display: "swap",
  variable: "--font-readex",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(site.url),
    title: { default: t("defaultTitle"), template: `%s | Humongous` },
    description: t("description"),
    applicationName: "Humongous",
    openGraph: { siteName: "Humongous", type: "website", locale: locale === "ar" ? "ar_JO" : "en_JO" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "a11y" });
  const settings = await getSettings();
  // Shoppers' browsers get the storefront copy only, not the admin's.
  const { admin: _admin, customerMessages: _cm, ...storefrontMessages } = await getMessages();
  const navCategories = (await getShopCategories()).map((c) => ({ slug: c.slug, name: c.name[locale] }));

  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={readex.variable} suppressHydrationWarning>
      <body>
        <JsonLd data={organizationLd(settings.whatsapp, (await getTranslations({ locale: "ar", namespace: "meta" }))("siteName"))} />
        <JsonLd data={websiteLd(locale, (await getTranslations({ locale, namespace: "meta" }))("description"))} />
        <NextIntlClientProvider messages={storefrontMessages}>
          <SiteSettingsProvider value={{ whatsapp: settings.whatsapp, cliqAlias: settings.cliqAlias }}>
          <BagProvider>
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-paper"
            >
              {t("skipToContent")}
            </a>
            <LocaleSuggest />
            <AnnouncementBar />
            <Header categories={navCategories} />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer />
            <WhatsAppFab />
          </BagProvider>
          </SiteSettingsProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
