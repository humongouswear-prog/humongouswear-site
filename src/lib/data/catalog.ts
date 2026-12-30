import "server-only";
import { cache } from "react";
import { getDb } from "@/lib/db";
import type { Category, Product, Size, SizeGuideRow } from "./types";
import { SIZE_ORDER } from "./types";
import { withSportsBras } from "./shop-categories";

/**
 * Storefront catalogue reads: active categories, products, colours, images and variants only.
 * The server connects with full rights, so the `is_active` filters here are what keeps drafts private.
 */
type Row = Record<string, unknown>;
const s = (r: Row, k: string) => (r[k] as string | null) ?? "";
const l10n = (r: Row, k: string) => ({ en: s(r, `${k}_en`), ar: s(r, `${k}_ar`) });
const bySort = (a: Row, b: Row) => Number(a.sort ?? 0) - Number(b.sort ?? 0);

export function mapProduct(r: Row): Product {
  const colorRows = ((r.colors as Row[]) ?? []).sort(bySort);
  const images = ((r.images as Row[]) ?? []).sort(bySort);
  const colorSlug = new Map(colorRows.map((c) => [c.id as string, c.slug as string]));
  const guide = r.guide as Row | null;
  return {
    id: r.id as string,
    slug: r.slug as string,
    category: r.category_slug as string,
    name: l10n(r, "name"),
    description: l10n(r, "description"),
    details: l10n(r, "details"),
    fit: l10n(r, "fit"),
    care: l10n(r, "care"),
    priceJod: Number(r.price_jod),
    compareAtJod: r.compare_at_jod == null ? null : Number(r.compare_at_jod),
    isFeatured: Boolean(r.is_featured),
    madeInJordan: r.made_in_jordan !== false,
    sort: Number(r.sort ?? 0),
    seoTitle: r.seo_title_en ? l10n(r, "seo_title") : null,
    seoDescription: r.seo_description_en ? l10n(r, "seo_description") : null,
    sizeGuide: guide
      ? { name: s(guide, "name"), unit: "cm", rows: guide.rows as SizeGuideRow[], fitNote: l10n(guide, "fit_note") }
      : null,
    colors: colorRows.map((c) => ({
      slug: c.slug as string,
      name: l10n(c, "name"),
      hex: c.hex as string,
      backPrint: s(c, "back_print"),
      images: images.filter((i) => i.color_id === c.id).map((i) => ({ url: i.url as string, alt: l10n(i, "alt") })),
    })),
    variants: ((r.variants as Row[]) ?? [])
      .map((v) => ({
        id: v.id as string,
        sku: v.sku as string,
        color: colorSlug.get(v.color_id as string) ?? "",
        size: v.size as Size,
        stock: Number(v.stock),
      }))
      .sort((a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)),
  };
}

/** One row per product with its children as JSON. `activeOnly` = storefront view. */
export function productQuery(where: string) {
  return `
    select p.*, c.slug as category_slug,
      (select to_jsonb(g) from size_guides g where g.id = p.size_guide_id) as guide,
      coalesce((select jsonb_agg(to_jsonb(pc)) from product_colors pc where pc.product_id = p.id), '[]') as colors,
      coalesce((select jsonb_agg(to_jsonb(pi)) from product_images pi where pi.product_id = p.id), '[]') as images,
      coalesce((select jsonb_agg(to_jsonb(v)) from variants v where v.product_id = p.id and v.is_active), '[]') as variants
    from products p join categories c on c.id = p.category_id
    where ${where}
    order by p.sort, p.created_at`;
}

export const getAllProducts = cache(async (): Promise<Product[]> => {
  const db = await getDb();
  const rows = await db.query(productQuery("p.is_active and c.is_active"));
  return rows.map(mapProduct);
});

export const getProduct = cache(async (slug: string) => (await getAllProducts()).find((p) => p.slug === slug) ?? null);

/** Active categories that have at least one active product, so the shop never shows empty shelves. */
export const getShopCategories = cache(async (): Promise<Category[]> => {
  const db = await getDb();
  const rows = await db.query<Row>(`
    select c.* from categories c
    where c.is_active and exists (select 1 from products p where p.category_id = c.id and p.is_active)
    order by c.sort`);
  const categories = rows.map((c) => ({ slug: c.slug as string, name: l10n(c, "name"), sort: Number(c.sort), isActive: true }));
  return withSportsBras(categories, await getAllProducts());
});

// ───────────── Stock helpers (pure) ─────────────
export const colorStock = (p: Product, color: string) =>
  p.variants.filter((v) => v.color === color).reduce((n, v) => n + v.stock, 0);

export const sizesFor = (p: Product) => SIZE_ORDER.filter((sz) => p.variants.some((v) => v.size === sz));
