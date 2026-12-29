import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";
import { Hero } from "@/components/home/Hero";
import { FirstDrop } from "@/components/home/FirstDrop";
import { SecondDrop } from "@/components/home/SecondDrop";
import { StorySplit } from "@/components/home/StorySplit";
import { InstagramBand } from "@/components/home/InstagramBand";
import { OrderingBand } from "@/components/home/OrderingBand";
import { HomeStickyBar } from "@/components/home/HomeStickyBar";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = (await params).locale as Locale;
  const t = await getTranslations({ locale, namespace: "meta" });
  // The homepage uses the full default title, not "… | Humongous".
  return { ...pageMeta({ locale, path: "", description: t("description") }), title: { absolute: t("defaultTitle") } };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  return (
    <div>
      <Hero />
      <FirstDrop locale={locale} />
      <SecondDrop locale={locale} />
      <StorySplit locale={locale} />
      <InstagramBand />
      <OrderingBand />
      <HomeStickyBar />
    </div>
  );
}
