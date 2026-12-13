import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getProduct } from "@/lib/data/catalog";
import { getSettings } from "@/lib/data/settings";
import { ProductTile } from "@/components/product/ProductTile";

export async function FirstDrop({ locale }: { locale: Locale }) {
  const t = await getTranslations("home.drop");
  const product = await getProduct((await getSettings()).home.featuredSlug ?? "");
  if (!product) return null;

  return (
    <section aria-labelledby="drop-title" className="site pt-[clamp(80px,10vw,160px)]">
      <div className="mb-8 md:mb-12">
        <h2 id="drop-title" className="text-h2">
          {t("title")}
        </h2>
        <p className="measure mt-4 text-lead text-stone">{t("body")}</p>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-6">
        {product.colors.map((c) => (
          <li key={c.slug}>
            <ProductTile product={product} color={c} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  );
}
