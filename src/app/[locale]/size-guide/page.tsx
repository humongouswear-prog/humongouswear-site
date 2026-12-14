import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getAllProducts } from "@/lib/data/catalog";
import { SizeGuideContent } from "@/components/product/SizeGuideContent";

export async function generateMetadata({ params }: PageProps<"/[locale]/size-guide">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "sizeGuide" });
  return pageMeta({ locale: locale as Locale, path: "/size-guide", title: t("title"), description: t("metaDescription") });
}

export default async function SizeGuidePage({ params }: PageProps<"/[locale]/size-guide">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("sizeGuide");
  const products = (await getAllProducts()).filter((p) => p.sizeGuide);

  return (
    <div className="site pt-10 md:pt-16">
      <h1 className="text-h1">{t("title")}</h1>
      {products.map((p) => (
        <section key={p.slug} aria-labelledby={`sg-${p.slug}`} className="mt-12 max-w-2xl">
          <h2 id={`sg-${p.slug}`} className="text-h3">
            {p.name[locale]}
          </h2>
          <div className="mt-6">
            <SizeGuideContent guide={p.sizeGuide} productName={p.name[locale]} />
          </div>
        </section>
      ))}
    </div>
  );
}
