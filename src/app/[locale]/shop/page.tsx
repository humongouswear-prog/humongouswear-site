import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getAllProducts, getShopCategories } from "@/lib/data/catalog";
import { ShopView } from "@/components/shop/ShopView";
import { JsonLd } from "@/lib/seo";
import { breadcrumbLd } from "@/lib/jsonld";

export async function generateMetadata({ params }: PageProps<"/[locale]/shop">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "shop" });
  return pageMeta({ locale: locale as Locale, path: "/shop", title: t("title"), description: t("metaDescription") });
}

export default async function ShopPage({ params, searchParams }: PageProps<"/[locale]/shop">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const query = (await searchParams) as Record<string, string | undefined>;
  const [products, categories] = await Promise.all([getAllProducts(), getShopCategories()]);
  const tNav = await getTranslations("nav");
  return (
    <>
      <JsonLd data={breadcrumbLd(locale, [{ name: tNav("home"), path: "" }, { name: tNav("shop"), path: "/shop" }])} />
      <ShopView locale={locale} category={null} categories={categories} products={products} query={query} />
    </>
  );
}
