import Image from "next/image";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { TankArt } from "@/components/product/TankArt";
import { listProductsAdmin } from "@/lib/admin/data";
import { formatPrice } from "@/lib/format";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  const [t, locale, products] = await Promise.all([getTranslations("admin.products"), getLocale(), listProductsAdmin()]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h2 font-extralight">{t("title")}</h1>
        <Link href="/admin/products/new" className="btn btn-primary">
          {t("new")}
        </Link>
      </div>
      {products.length === 0 ? (
        <p className="mt-8 text-lead text-stone">{t("empty")}</p>
      ) : (
        <ul className="mt-8 divide-y divide-mist border-y border-mist">
          {products.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/products/${p.id}`} className="flex items-center gap-4 py-4 hover:bg-mist/50 md:px-2">
                <span className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden bg-mist">
                  {p.image ? (
                    <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />
                  ) : (
                    <TankArt color={p.hexes[0] ?? "#C9C9C9"} className="absolute inset-x-[12%] bottom-[8%] h-[80%] w-[76%]" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{locale === "ar" ? p.name.ar : p.name.en}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-stone">
                    <span>{p.category}</span>
                    <span className="flex gap-1" aria-label={t("colours", { count: p.colours })}>
                      {p.hexes.map((h) => (
                        <span key={h} className="size-3 rounded-full ring-1 ring-stone/30" style={{ background: h }} />
                      ))}
                    </span>
                    <span className="tabular">{t("stock", { count: p.stock })}</span>
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1 text-end">
                  <span className="tabular">{formatPrice(p.priceJod, locale as "en")}</span>
                  <span className={`text-meta ${p.isActive ? "text-hippo" : "text-stone"}`}>
                    {p.isActive ? t("active") : t("hidden")}
                    {p.isFeatured ? `, ${t("featured")}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
