import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getProduct } from "@/lib/data/catalog";
import { ProductTile } from "@/components/product/ProductTile";

export const SECOND_DROP_SLUG = "cutout-sports-bra";

/** The sports bra, laid out like the first drop. Hidden while the product is off sale. */
export async function SecondDrop({ locale }: { locale: Locale }) {
  const t = await getTranslations("home.secondDrop");
  const product = await getProduct(SECOND_DROP_SLUG);
  if (!product) return null;

  return (
    <section aria-labelledby="second-drop-title" className="site pt-[clamp(80px,10vw,160px)]">
      <div className="mb-8 md:mb-12">
        <h2 id="second-drop-title" className="text-h2">
          {t("title")}
        </h2>
        <p className="measure mt-4 text-lead text-stone">{t("body")}</p>
      </div>
      {/* Three colours, so three columns on desktop fill the row. */}
      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-6">
        {product.colors.map((c) => (
          <li key={c.slug}>
            <ProductTile product={product} color={c} locale={locale} sizes="(min-width: 768px) 33vw, 50vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
