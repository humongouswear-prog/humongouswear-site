import type { Category, Product } from "./types";

/**
 * "Sports Bras" in the shop menu, directly below Tops (owner, 2026-12-30). It is a view over the
 * catalogue, not a database category: every product on sale with "sports bra" in its English name
 * is listed here and also stays in its own category.
 */
const SPORTS_BRAS: Category = { slug: "sports-bras", name: { en: "Sports Bras", ar: "حمالات رياضية" }, sort: 0, isActive: true };

const isSportsBra = (p: Product) => /\bsports?\s+bras?\b/i.test(p.name.en);

export const inCategory = (p: Product, slug: string) => p.category === slug || (slug === SPORTS_BRAS.slug && isSportsBra(p));

/** Adds Sports Bras right after Tops while at least one is on sale. Everything else keeps its order. */
export function withSportsBras(categories: Category[], products: Product[]): Category[] {
  if (!products.some((p) => inCategory(p, SPORTS_BRAS.slug))) return categories;
  // If the owner later adds a real category at the same address, use its names.
  const entry = categories.find((c) => c.slug === SPORTS_BRAS.slug) ?? SPORTS_BRAS;
  const rest = categories.filter((c) => c.slug !== SPORTS_BRAS.slug);
  const at = rest.findIndex((c) => c.slug === "tops") + 1 || rest.length;
  return [...rest.slice(0, at), entry, ...rest.slice(at)];
}
