import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Category, Product, ProductColor, Size } from "@/lib/data/types";
import { SIZE_ORDER } from "@/lib/data/types";
import { inCategory } from "@/lib/data/shop-categories";
import { ProductTile } from "@/components/product/ProductTile";

export type ShopQuery = { color?: string; size?: string; sort?: string };
type Sort = "featured" | "price-asc" | "price-desc";

type Props = {
  locale: Locale;
  category: Category | null;
  categories: Category[];
  products: Product[];
  query: ShopQuery;
};

/** Filters are plain links that rewrite the URL: they work without JavaScript and are shareable. */
export async function ShopView({ locale, category, categories, products, query }: Props) {
  const t = await getTranslations("shop");
  const sort: Sort = query.sort === "price-asc" || query.sort === "price-desc" ? query.sort : "featured";
  const shelf = category ? products.filter((p) => inCategory(p, category.slug)) : products;

  // Options come from what is actually available, so no filter leads to an empty shelf.
  const colorOptions = new Map<string, ProductColor>();
  shelf.forEach((p) => p.colors.forEach((c) => colorOptions.has(c.slug) || colorOptions.set(c.slug, c)));
  const sizeOptions = SIZE_ORDER.filter((sz) =>
    shelf.some((p) => p.variants.some((v) => v.size === sz && v.stock > 0)),
  );
  const color = query.color && colorOptions.has(query.color) ? query.color : undefined;
  const size = query.size && sizeOptions.includes(query.size as Size) ? (query.size as Size) : undefined;

  const items = shelf
    .flatMap((p) => p.colors.map((c) => ({ product: p, color: c })))
    .filter((i) => !color || i.color.slug === color)
    .filter((i) => !size || i.product.variants.some((v) => v.color === i.color.slug && v.size === size && v.stock > 0));
  if (sort !== "featured") {
    items.sort((a, b) => (a.product.priceJod - b.product.priceJod) * (sort === "price-asc" ? 1 : -1));
  }

  const base = category ? `/shop/${category.slug}` : "/shop";
  const current = { color, size, sort: sort === "featured" ? undefined : sort };
  const href = (patch: Partial<typeof current>, pathname = base) => {
    const q = Object.fromEntries(Object.entries({ ...current, ...patch }).filter(([, v]) => v)) as Record<string, string>;
    return { pathname, query: q };
  };

  const chip = (active: boolean) =>
    `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-meta whitespace-nowrap transition-colors ${
      active ? "border-ink bg-ink text-paper" : "border-mist bg-paper hover:border-ink"
    }`;

  return (
    <div className="site pt-10 md:pt-16">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="text-h1">{category ? category.name[locale] : t("title")}</h1>
        <p className="text-stone tabular" aria-live="polite">
          {t("count", { count: items.length })}
        </p>
      </div>

      <nav aria-label={t("filters")} className="mt-8 space-y-3 md:mt-10">
        {categories.length > 1 && (
          <FilterRow label={t("categories")}>
            <Link href={href({}, "/shop")} className={chip(!category)} aria-current={!category ? "page" : undefined} scroll={false}>
              {t("all")}
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={href({}, `/shop/${c.slug}`)}
                className={chip(category?.slug === c.slug)}
                aria-current={category?.slug === c.slug ? "page" : undefined}
                scroll={false}
              >
                {c.name[locale]}
              </Link>
            ))}
          </FilterRow>
        )}
        <FilterRow label={t("colour")}>
          {[...colorOptions.values()].map((c) => {
            const active = color === c.slug;
            return (
              <Link
                key={c.slug}
                href={href({ color: active ? undefined : c.slug })}
                className={chip(active)}
                aria-current={active ? "true" : undefined}
                scroll={false}
              >
                <span
                  className="size-3 rounded-full"
                  style={{ background: c.hex, boxShadow: "inset 0 0 0 1px rgb(127 127 127 / .5)" }}
                  aria-hidden="true"
                />
                {c.name[locale]}
              </Link>
            );
          })}
        </FilterRow>
        <FilterRow label={t("size")}>
          {sizeOptions.map((sz) => {
            const active = size === sz;
            return (
              <Link
                key={sz}
                href={href({ size: active ? undefined : sz })}
                className={`${chip(active)} min-w-11 justify-center`}
                aria-current={active ? "true" : undefined}
                scroll={false}
              >
                {sz}
              </Link>
            );
          })}
        </FilterRow>
        <FilterRow label={t("sort")}>
          {(["featured", "price-asc", "price-desc"] as const).map((s) => (
            <Link
              key={s}
              href={href({ sort: s === "featured" ? undefined : s })}
              className={chip(sort === s)}
              aria-current={sort === s ? "true" : undefined}
              scroll={false}
            >
              {t(s === "featured" ? "sortFeatured" : s === "price-asc" ? "sortPriceAsc" : "sortPriceDesc")}
            </Link>
          ))}
        </FilterRow>
      </nav>

      {items.length > 0 ? (
        <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 md:mt-14 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {items.map((i, n) => (
            <li key={`${i.product.slug}-${i.color.slug}`}>
              <ProductTile product={i.product} color={i.color} locale={locale} priority={n < 4} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-14">
          <p className="text-lead">{t("empty")}</p>
          <Link href={base} className="btn btn-secondary mt-6">
            {t("clear")}
          </Link>
        </div>
      )}
    </div>
  );
}

/** Mobile: one horizontally scrolling chip bar per group. Desktop: a quiet labelled row. */
function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <p className="hidden w-20 shrink-0 text-meta text-stone md:block">{label}</p>
      <div
        role="group"
        aria-label={label}
        className="-mx-[var(--margin)] flex gap-2 overflow-x-auto px-[var(--margin)] [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
      >
        {children}
      </div>
    </div>
  );
}
