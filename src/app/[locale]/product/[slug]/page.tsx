import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { colorStock, getAllProducts, getProduct, getShopCategories, sizesFor } from "@/lib/data/catalog";
import { getSettings } from "@/lib/data/settings";
import { absoluteUrl, JsonLd } from "@/lib/seo";
import { breadcrumbLd } from "@/lib/jsonld";
import { formatPrice } from "@/lib/format";
import { site } from "@/lib/site";
import { ProductView, type ProductViewData } from "@/components/product/ProductView";
import { ProductTile } from "@/components/product/ProductTile";

type Props = PageProps<"/[locale]/product/[slug]">;

export async function generateStaticParams() {
  // In development Next calls this from a separate worker process, which can't share the local
  // database; pages render on demand instead. Production builds pre-render every product.
  if (process.env.NODE_ENV === "development") return [];
  const products = await getAllProducts();
  return routing.locales.flatMap((locale) => products.map((p) => ({ locale, slug: p.slug })));
}

async function resolve(props: Props) {
  const { locale, slug } = (await props.params) as { locale: Locale; slug: string };
  const product = await getProduct(slug);
  if (!product) notFound();
  const requested = (await props.searchParams).color;
  const color =
    product.colors.find((c) => c.slug === requested) ??
    product.colors.find((c) => colorStock(product, c.slug) > 0) ??
    product.colors[0]!;
  return { locale, product, color };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, product, color } = await resolve(props);
  const t = await getTranslations({ locale, namespace: "product" });
  const title =
    product.seoTitle?.[locale] ||
    t("metaTitle", { name: product.name[locale], color: locale === "en" ? color.name.en.toLowerCase() : color.name.ar });
  const path = `/product/${product.slug}`;
  return pageMeta({ locale, path, title, ownImage: true, description: product.seoDescription?.[locale] || product.description[locale] });
}

export default async function ProductPage(props: Props) {
  const { locale, product, color } = await resolve(props);
  setRequestLocale(locale);
  const t = await getTranslations("product");
  const live = await getSettings();

  const data: ProductViewData = {
    slug: product.slug,
    name: product.name[locale],
    priceJod: product.priceJod,
    description: product.description[locale],
    sections: [
      { title: t("detailsFabric"), body: product.details[locale] },
      { title: t("fit"), body: product.fit[locale] },
      { title: t("care"), body: product.care[locale] },
      {
        title: t("deliveryPayment"),
        body: t("deliveryText", {
          fee: formatPrice(live.deliveryFeeJod, locale),
          amman: formatPrice(live.deliveryFeeAmmanJod, locale),
          eta: live.deliveryEta[locale],
        }),
      },
    ].filter((s) => s.body),
    colors: product.colors.map((c) => ({
      slug: c.slug,
      name: c.name[locale],
      hex: c.hex,
      backPrint: c.backPrint,
      images: c.images.map((i) => ({ url: i.url, alt: i.alt[locale] })),
    })),
    variants: product.variants.map(({ id, color, size, stock }) => ({ id, color, size, stock })),
    sizes: sizesFor(product),
    sizeGuide: product.sizeGuide,
    madeInJordan: product.madeInJordan,
    initialColor: color.slug,
  };

  const url = `${site.url}/${locale}/product/${product.slug}`;
  const [settings, categories, tNav] = await Promise.all([getSettings(), getShopCategories(), getTranslations("nav")]);
  const category = categories.find((c) => c.slug === product.category);
  const photos = product.colors.flatMap((c) => c.images.map((i) => absoluteUrl(i.url)));
  const shipping = [
    {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: settings.deliveryFeeAmmanJod.toFixed(3), currency: "JOD" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "JO", addressRegion: "Amman" },
    },
    {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: settings.deliveryFeeJod.toFixed(3), currency: "JOD" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "JO" },
    },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name[locale],
    description: product.description[locale],
    sku: product.slug,
    url,
    brand: { "@type": "Brand", name: "Humongous" },
    ...(category ? { category: category.name[locale] } : {}),
    ...(product.madeInJordan ? { countryOfOrigin: "JO" } : {}),
    image: photos.length ? photos : [`${url}/opengraph-image`],
    offers: product.variants.map((v) => {
      const c = product.colors.find((x) => x.slug === v.color);
      return {
        "@type": "Offer",
        sku: v.sku,
        name: [product.name[locale], c?.name[locale], v.size].join(locale === "ar" ? "، " : ", "),
        url: `${url}?color=${v.color}`,
        price: product.priceJod.toFixed(3),
        priceCurrency: "JOD",
        availability: v.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        ...(c ? { color: c.name[locale] } : {}),
        size: v.size,
        seller: { "@id": `${site.url}/#organization` },
        shippingDetails: shipping,
      };
    }),
  };

  const others = (await getAllProducts()).filter((p) => p.slug !== product.slug).slice(0, 4);

  return (
    <div className="site pt-4 md:pt-10">
      <JsonLd data={jsonLd} />
      <JsonLd
        data={breadcrumbLd(locale, [
          { name: tNav("home"), path: "" },
          { name: tNav("shop"), path: "/shop" },
          ...(category ? [{ name: category.name[locale], path: `/shop/${category.slug}` }] : []),
          { name: product.name[locale], path: `/product/${product.slug}` },
        ])}
      />
      <ProductView data={data} />

      {others.length > 0 && (
        <section aria-labelledby="pairs-title" className="pt-[clamp(80px,10vw,160px)]">
          <h2 id="pairs-title" className="text-h3">
            {t("pairsWell")}
          </h2>
          <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {others.map((p) => (
              <li key={p.slug}>
                <ProductTile product={p} color={p.colors[0]!} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
