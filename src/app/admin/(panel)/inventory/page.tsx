import { getLocale, getTranslations } from "next-intl/server";
import { StockMatrix } from "@/components/admin/StockMatrix";
import { getInventory, recentMovements } from "@/lib/admin/data";
import { fmtDate } from "@/lib/admin/format";

export const metadata = { title: "Stock" };

export default async function InventoryPage() {
  const [t, locale, products, moves] = await Promise.all([getTranslations("admin.inventory"), getLocale(), getInventory(), recentMovements()]);
  const reason = (r: string) => t(`reasons.${r}` as "reasons.restock");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h2 font-extralight">{t("title")}</h1>
        <a href="/admin/inventory/export" className="btn btn-secondary" download>
          {t("export")}
        </a>
      </div>
      <p className="mt-2 mb-8 text-stone">{t("hint")}</p>
      <StockMatrix products={products} />
      <section className="mt-14">
        <h2 className="text-h4 font-extralight">{t("recent")}</h2>
        {moves.length ? (
          <ul className="tabular mt-4 divide-y divide-mist border-y border-mist text-meta">
            {moves.map((m, i) => (
              <li key={i} className="grid grid-cols-[1fr_auto] gap-x-4 py-3 sm:grid-cols-[140px_1fr_auto]">
                <span className="text-stone">{fmtDate(m.createdAt, locale)}</span>
                <span className="order-first sm:order-none" dir="ltr" style={{ textAlign: "start" }}>
                  {m.sku}
                  <span className="ms-2 text-stone">
                    {reason(m.reason)}
                    {m.orderNumber ? ` HUM-${m.orderNumber}` : ""}
                  </span>
                </span>
                <span className={`text-end ${m.delta < 0 ? "text-stone" : "text-ink"}`} dir="ltr">{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-stone">{t("noMoves")}</p>
        )}
      </section>
    </>
  );
}
