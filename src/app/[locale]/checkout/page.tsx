import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getSettings } from "@/lib/data/settings";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return pageMeta({ locale: locale as Locale, path: "/checkout", title: t("metaTitle"), noindex: true });
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  return (
    <section className="site py-12 md:py-20">
      <CheckoutForm cliqAlias={settings.cliqAlias} />
    </section>
  );
}
