import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BagContents } from "@/components/bag/BagContents";

export async function generateMetadata({ params }: PageProps<"/[locale]/bag">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "bag" });
  return pageMeta({ locale: locale as Locale, path: "/bag", title: t("metaTitle"), noindex: true });
}

export default async function BagPage({ params }: PageProps<"/[locale]/bag">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("bag");
  return (
    <section className="site py-12 md:py-20">
      <div className="max-w-[640px]">
        <h1 className="text-h1 font-extralight">{t("title")}</h1>
        <div className="mt-10">
          <BagContents />
        </div>
      </div>
    </section>
  );
}
