import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { OrderRow } from "@/components/admin/OrderBits";
import { getToday, openMessageCount } from "@/lib/admin/data";
import { formatPrice } from "@/lib/format";

export const metadata = { title: "Today" };

export default async function TodayPage() {
  const [t, locale, data, messages] = await Promise.all([getTranslations("admin.today"), getLocale(), getToday(), openMessageCount()]);
  const price = (n: number) => formatPrice(n, locale as "en");

  const Section = ({ title, hint, count, children }: { title: string; hint?: string; count: number; children: React.ReactNode }) => (
    <section className="mt-12" aria-labelledby={title}>
      <h2 id={title} className="flex items-baseline gap-3 text-h4 font-extralight">
        {title}
        <span className="tabular text-lead text-stone">{count}</span>
        {hint && <span className="text-meta text-stone">{hint}</span>}
      </h2>
      {children}
    </section>
  );

  return (
    <>
      <h1 className="text-h2 font-extralight">{t("title")}</h1>
      <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-2 border-b-[1.5px] border-ink pb-6">
        <div>
          <p className="text-meta text-stone">{t("revenue")}</p>
          <p className="tabular text-h1 font-extralight">{price(data.revenue)}</p>
        </div>
        <p className="pb-3 text-lead text-stone">{t("ordersToday", { count: data.ordersToday })}</p>
      </div>
      {messages > 0 && (
        <Link href="/admin/messages" className="link mt-6 inline-flex min-h-11 items-center font-medium text-hippo">
          {t("messages", { count: messages })}
        </Link>
      )}

      <Section title={t("cliq")} count={data.cliq.length}>
        {data.cliq.length ? (
          <ul className="mt-4 divide-y divide-mist border-y border-mist">{data.cliq.map((o) => <OrderRow key={o.id} order={o} />)}</ul>
        ) : (
          <p className="mt-3 text-stone">{t("cliqEmpty")}</p>
        )}
      </Section>

      <Section title={t("newOrders")} count={data.newOrders.length}>
        {data.newOrders.length ? (
          <ul className="mt-4 divide-y divide-mist border-y border-mist">{data.newOrders.map((o) => <OrderRow key={o.id} order={o} />)}</ul>
        ) : (
          <p className="mt-3 text-stone">{t("newEmpty")}</p>
        )}
        <Link href="/admin/orders" className="link mt-4 inline-flex min-h-11 items-center">
          {t("viewAll")}
        </Link>
      </Section>

      <Section title={t("lowStock")} hint={t("lowStockHint")} count={data.low.length}>
        {data.low.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.low.map((v) => (
              <li key={v.variantId} className="flex items-center gap-3 rounded-[10px] border-[1.5px] border-mist px-4 py-3">
                <span className="size-5 shrink-0 rounded-full ring-1 ring-stone/30" style={{ background: v.hex }} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">
                  {v.product}, {v.color}, {v.size}
                </span>
                <span className={`tabular whitespace-nowrap text-meta ${v.stock === 0 ? "text-hippo" : "text-stone"}`}>
                  {v.stock === 0 ? t("soldOut") : t("left", { count: v.stock })}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-stone">{t("lowEmpty")}</p>
        )}
        <Link href="/admin/inventory" className="link mt-4 inline-flex min-h-11 items-center">
          {t("restock")}
        </Link>
      </Section>
    </>
  );
}
