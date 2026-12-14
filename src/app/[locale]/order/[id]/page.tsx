import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ClearBag } from "@/components/bag/ClearBag";
import { Hippo } from "@/components/brand/Hippo";
import { WhatsAppIcon, InstagramIcon } from "@/components/brand/icons";
import { getSettings } from "@/lib/data/settings";
import { formatPrice } from "@/lib/format";
import { getOrderByPublicId } from "@/lib/orders/store";
import { formatJordanMobile } from "@/lib/orders/phone";
import { orderLabel } from "@/lib/orders/types";
import { site } from "@/lib/site";
import { waLink } from "@/lib/whatsapp";

// The public id is 18 random hex chars, so the URL itself is the only key to the order.
const ID = /^[a-f0-9]{12,40}$/;

export async function generateMetadata({ params }: PageProps<"/[locale]/order/[id]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "order" });
  return { title: t("placed"), robots: { index: false, follow: false }, alternates: { canonical: null } };
}

export default async function OrderPage({ params, searchParams }: PageProps<"/[locale]/order/[id]">) {
  const { locale, id } = await params;
  const { placed } = await searchParams;
  setRequestLocale(locale);
  if (!ID.test(id)) notFound();
  const order = await getOrderByPublicId(id);
  if (!order) notFound();

  const [t, tBag, tCheckout, settings] = await Promise.all([
    getTranslations("order"),
    getTranslations("bag"),
    getTranslations("checkout"),
    getSettings(),
  ]);
  const price = (n: number) => formatPrice(n, locale as "en" | "ar");
  const label = orderLabel(order.number);
  const eta = settings.deliveryEta[locale as "en" | "ar"];

  return (
    <section className="page-order site pt-12 pb-12 md:pt-16 md:pb-20">
      {placed && <ClearBag />}
      {/* The hippo surfaces once to celebrate a fresh order; on later visits it just sits there. */}
      <div className="ms-[6%] w-fit overflow-hidden" aria-hidden="true">
        <Hippo variant="purple" className={`order-hippo block h-14 w-auto md:h-20${placed ? " rise" : ""}`} />
      </div>
      <hr className="waterline" />
      <div className="grid-12 mt-10 gap-y-12 md:mt-14">
        <div className="col-span-full md:col-span-7">
          <p className="text-lead text-hippo">{t("placed")}</p>
          <h1 className="mt-3 text-h1 font-extralight">
            <span className="sr-only">{t("number")} </span>
            <bdi dir="ltr" className="tabular">{label}</bdi>
          </h1>
          <p className="measure mt-6 text-lead">{t("thanks", { name: order.customerName.split(" ")[0] ?? order.customerName })}</p>
          <p className="mt-2 text-stone">{t("eta", { eta })}</p>

          <div className="mt-10 border-s-[3px] border-hippo ps-5">
            {order.paymentMethod === "cod" ? (
              <p className="text-lead">{t("codNote", { total: price(order.total) })}</p>
            ) : order.paymentStatus === "paid" ? (
              <p className="text-lead">{t("cliqReceived")}</p>
            ) : (
              <>
                <h2 className="text-h5 font-medium">{t("cliqTitle")}</h2>
                <p className="mt-2 text-lead">
                  {t("cliqNote", { total: price(order.total), alias: settings.cliqAlias })}
                </p>
              </>
            )}
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <a
              href={waLink(t("waMessage", { number: label }), settings.whatsapp)}
              target="_blank"
              rel="noopener"
              className="btn btn-primary"
            >
              <WhatsAppIcon className="size-5" />
              {t("message")}
            </a>
            <a href={site.instagramUrl} target="_blank" rel="noopener" className="btn btn-secondary">
              <InstagramIcon className="size-5" />
              {t("follow")} <bdi dir="ltr">@{site.instagramHandle}</bdi>
            </a>
          </div>
        </div>

        <aside className="col-span-full md:col-span-4 md:col-start-9">
          <h2 className="text-h4 font-extralight">{t("items")}</h2>
          <ul className="mt-6 divide-y divide-mist border-y border-mist">
            {order.items.map((i, n) => (
              <li key={n} className="flex justify-between gap-4 py-4">
                <div>
                  <p>{i.productName}</p>
                  <p className="text-meta text-stone">{tBag("lineMeta", { color: i.colorName, size: i.size })}</p>
                  <p className="tabular text-meta text-stone">× {i.qty}</p>
                </div>
                <p className="tabular whitespace-nowrap">{price(i.unitPrice * i.qty)}</p>
              </li>
            ))}
          </ul>
          <dl className="tabular mt-6 space-y-2">
            <div className="flex justify-between">
              <dt className="text-stone">{tBag("subtotal")}</dt>
              <dd>{price(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone">{tBag("delivery")}</dt>
              <dd>{price(order.deliveryFee)}</dd>
            </div>
            <div className="flex justify-between border-t-[1.5px] border-ink pt-3 text-lead font-medium">
              <dt>{tBag("total")}</dt>
              <dd>{price(order.total)}</dd>
            </div>
          </dl>

          <h2 className="mt-10 text-h5 font-medium">{t("deliverTo")}</h2>
          <address className="mt-2 not-italic text-stone">
            {order.customerName}
            <br />
            <bdi dir="ltr">{formatJordanMobile(order.phone)}</bdi>
            <br />
            {tCheckout(`governorates.${order.governorate}` as "governorates.Amman")}, {order.area}
            <br />
            {order.address}
          </address>

          <Link href="/shop" className="link mt-10 inline-block">
            {t("keepShopping")}
          </Link>
        </aside>
      </div>
    </section>
  );
}
