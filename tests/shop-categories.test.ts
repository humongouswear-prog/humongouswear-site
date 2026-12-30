import { describe, expect, it } from "vitest";
import { inCategory, withSportsBras } from "@/lib/data/shop-categories";
import type { Category, Product } from "@/lib/data/types";

const cat = (slug: string): Category => ({ slug, name: { en: slug, ar: slug }, sort: 1, isActive: true });
const product = (en: string, category = "tops") => ({ name: { en, ar: "" }, category }) as Product;
const slugs = (c: Category[]) => c.map((x) => x.slug);

describe("Sports Bras in the shop menu", () => {
  const bra = product("Cutout sports bra");
  const tank = product("Muscle tank");

  it("sits directly below Tops and leaves the rest in order", () => {
    expect(slugs(withSportsBras([cat("tops"), cat("bottoms")], [tank, bra]))).toEqual(["tops", "sports-bras", "bottoms"]);
    expect(slugs(withSportsBras([cat("sports-bras"), cat("tops")], [bra]))).toEqual(["tops", "sports-bras"]);
    expect(slugs(withSportsBras([cat("bottoms")], [bra]))).toEqual(["bottoms", "sports-bras"]);
  });
  it("is hidden when no sports bra is on sale", () => {
    expect(slugs(withSportsBras([cat("tops")], [tank]))).toEqual(["tops"]);
  });
  it("lists sports bras, which also stay in their own category", () => {
    expect([bra, tank].map((p) => inCategory(p, "sports-bras"))).toEqual([true, false]);
    expect([bra, tank].map((p) => inCategory(p, "tops"))).toEqual([true, true]);
    expect(inCategory(product("Mesh Sport Bra", "new"), "sports-bras")).toBe(true);
  });
});
