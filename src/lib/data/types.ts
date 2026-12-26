import type { Locale } from "@/i18n/routing";

export type L10n = Record<Locale, string>;
export type Size = "S" | "M" | "L" | "XL";
export const SIZE_ORDER: Size[] = ["S", "M", "L", "XL"];

export type Category = { slug: string; name: L10n; sort: number; isActive: boolean };

export type ProductImage = { url: string; alt: L10n };

export type ProductColor = {
  slug: string;
  name: L10n;
  backPrint: string; // words printed on the back, as printed; "" = none
  hex: string; // sampled from the product photos (migration 0006)
  images: ProductImage[]; // empty until the owner supplies photos (§13.5)
};

export type Variant = { id: string; sku: string; color: string; size: Size; stock: number };

/** Flat pieces use chest/shoulder; fitted pieces use bust/bottom, measured all the way around. */
export type SizeGuideRow = {
  size: Size;
  length: number | null;
  chest?: number | null;
  shoulder?: number | null;
  bust?: number | null;
  bottom?: number | null;
};
export type SizeGuide = { name: string; unit: "cm"; rows: SizeGuideRow[]; fitNote: L10n };

export type Product = {
  id: string;
  slug: string;
  category: string;
  name: L10n;
  description: L10n;
  details: L10n;
  fit: L10n;
  care: L10n;
  priceJod: number;
  compareAtJod: number | null;
  isFeatured: boolean;
  madeInJordan: boolean; // false hides the origin line on this product only
  sort: number;
  seoTitle: L10n | null;
  seoDescription: L10n | null;
  sizeGuide: SizeGuide | null;
  colors: ProductColor[];
  variants: Variant[];
};
