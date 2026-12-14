import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getAllProducts, getShopCategories } from "@/lib/data/catalog";
import { ShopView } from "@/components/shop/ShopView";
import { JsonLd } from "@/lib/seo";
import { breadcrumbLd } from "@/lib/jsonld";

export async function generateMetadata({ params }: PageProps<"/[locale]/shop/[category]">): Promise<Metadata> {
  const { locale, category } = (await params) as { locale: Locale; category: string };
  const cat = (await getShopCategories()).find((c) => c.slug === category);
  if (!cat) return {};
  const t = await getTranslations({ locale, namespace: "shop" });
  return pageMeta({ locale, path: `/shop/${category}`, title: cat.name[locale], description: t("metaDescription") });
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[locale]/shop/[category]">) {
  const { locale, category } = (await params) as { locale: Locale; category: string };
  setRequestLocale(locale);
  const query = (await searchParams) as Record<string, string | undefined>;
  const [products, categories] = await Promise.all([getAllProducts(), getShopCategories()]);
  const cat = categories.find((c) => c.slug === category);
  if (!cat) notFound(); // inactive or empty categories are hidden, never shown as empty shelves
  const tNav = await getTranslations("nav");
  const crumbs = [
    { name: tNav("home"), path: "" },
    { name: tNav("shop"), path: "/shop" },
    { name: cat.name[locale], path: `/shop/${cat.slug}` },
  ];
  return (
    <>
      <JsonLd data={breadcrumbLd(locale, crumbs)} />
      <ShopView locale={locale} category={cat} categories={categories} products={products} query={query} />
    </>
  );
}
