import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getAllProducts, getShopCategories } from "@/lib/data/catalog";
import { site } from "@/lib/site";

export const revalidate = 3600;

/** Every public page in both languages, each listing its other-language twin (brief §10). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([getAllProducts(), getShopCategories()]);
  const paths: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" }[] = [
    { path: "", priority: 1, changeFrequency: "daily" },
    { path: "/shop", priority: 0.9, changeFrequency: "daily" },
    ...categories.map((c) => ({ path: `/shop/${c.slug}`, priority: 0.8, changeFrequency: "weekly" as const })),
    ...products.map((p) => ({ path: `/product/${p.slug}`, priority: 0.9, changeFrequency: "weekly" as const })),
    { path: "/size-guide", priority: 0.5, changeFrequency: "monthly" },
    { path: "/about", priority: 0.6, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
    { path: "/delivery-returns", priority: 0.4, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.2, changeFrequency: "yearly" },
  ];
  return paths.flatMap(({ path, priority, changeFrequency }) =>
    routing.locales.map((locale) => ({
      url: `${site.url}/${locale}${path}`,
      changeFrequency,
      priority,
      alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `${site.url}/${l}${path}`])) },
    })),
  );
}
