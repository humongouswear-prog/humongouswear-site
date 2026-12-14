import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { OrderRow } from "@/components/admin/OrderBits";
import { inputCls } from "@/components/admin/ui";
import { listOrders, orderCounts, ORDER_STATUSES } from "@/lib/admin/data";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "";
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const [t, tStatus, orders, counts] = await Promise.all([
    getTranslations("admin.orders"),
    getTranslations("admin.status"),
    listOrders({ status, q }),
    orderCounts(),
  ]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const href = (s: string) => `/admin/orders?${new URLSearchParams({ ...(s ? { status: s } : {}), ...(q ? { q } : {}) })}`;

  return (
    <>
      <h1 className="text-h2 font-extralight">{t("title")}</h1>
      <form className="mt-6 flex gap-2" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className="sr-only">
          {t("search")}
        </label>
        <input id="q" name="q" defaultValue={q} placeholder={t("search")} className={`${inputCls} flex-1`} inputMode="search" />
        <button type="submit" className="btn btn-secondary">
          {t("searchButton")}
        </button>
      </form>
      <nav aria-label={t("title")} className="-mx-5 mt-4 overflow-x-auto px-5 md:mx-0 md:px-0">
        <ul className="flex gap-2 whitespace-nowrap">
          {["", ...ORDER_STATUSES].map((s) => (
            <li key={s || "all"}>
              <Link
                href={href(s)}
                aria-current={status === s ? "page" : undefined}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-mist px-4 aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper"
              >
                {s ? tStatus(s as "new") : t("all")}
                <span className="tabular text-meta opacity-70">{s ? (counts[s] ?? 0) : total}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {orders.length ? (
        <ul className="mt-6 divide-y divide-mist border-y border-mist">{orders.map((o) => <OrderRow key={o.id} order={o} />)}</ul>
      ) : (
        <div className="mt-10">
          <p className="text-lead text-stone">{t("empty")}</p>
          {(q || status) && (
            <Link href="/admin/orders" className="link mt-3 inline-flex min-h-11 items-center">
              {t("clear")}
            </Link>
          )}
        </div>
      )}
    </>
  );
}
