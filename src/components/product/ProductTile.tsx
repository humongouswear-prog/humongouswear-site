import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Product, ProductColor } from "@/lib/data/types";
import { colorStock } from "@/lib/data/catalog";
import { formatPrice } from "@/lib/format";
import { PhotoFrame } from "@/components/ui/PhotoFrame";
import { TankArt } from "./TankArt";

/** One product in one colour: 4:5 image (second image on desktop hover), name, colour, price, colour dots. */
export async function ProductTile({
  product,
  color,
  locale,
  priority,
  sizes = "(min-width: 768px) 25vw, 50vw",
}: {
  product: Product;
  color: ProductColor;
  locale: Locale;
  priority?: boolean;
  /** How wide the photo is shown, so the right file size loads. */
  sizes?: string;
}) {
  const t = await getTranslations("product");
  const stock = colorStock(product, color.slug);
  const [first, second] = color.images;

  return (
    <Link href={{ pathname: `/product/${product.slug}`, query: { color: color.slug } }} className="group block">
      <div className="relative">
      <PhotoFrame
        src={first?.url}
        alt={first?.alt[locale] ?? ""}
        placeholder={t("photoPlaceholder")}
        className="aspect-[4/5]"
        sizes={sizes}
        priority={priority}
      >
        <TankArt color={color.hex} className="absolute inset-x-[14%] bottom-[8%] h-[78%] w-[72%]" />
      </PhotoFrame>
      {second && (
        <Image
          src={second.url}
          alt=""
          fill
          sizes={sizes}
          className="hidden object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:block"
        />
      )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="group-hover:text-hippo">{product.name[locale]}</p>
          <p className="text-meta text-stone">{color.name[locale]}</p>
        </div>
        <p className="tabular font-medium whitespace-nowrap">
          {stock === 0 ? (
            <span className="font-normal text-stone">{t("soldOut")}</span>
          ) : (
            formatPrice(product.priceJod, locale)
          )}
        </p>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-3">
        <ul className="flex gap-1.5" aria-label={t("colorsAvailable", { count: product.colors.length })}>
          {product.colors.map((c) => (
            <li
              key={c.slug}
              className={`size-3 rounded-full ring-offset-2 ${c.slug === color.slug ? "ring-1 ring-ink" : ""}`}
              style={{ background: c.hex, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .12)" }}
            >
              <span className="sr-only">{c.name[locale]}</span>
            </li>
          ))}
        </ul>
        {stock > 0 && stock <= 3 && <p className="text-meta text-stone">{t("onlyLeft", { count: stock })}</p>}
      </div>
    </Link>
  );
}
