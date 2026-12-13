import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { formatPrice } from "@/lib/format";
import { formatJordanMobile } from "@/lib/orders/phone";
import { orderLabel, type OrderRecord } from "@/lib/orders/types";
import { fmtDate } from "@/lib/admin/format";

const STATUS_STYLE: Record<string, string> = {
  new: "bg-hippo text-paper",
  confirmed: "bg-ink text-paper",
  out_for_delivery: "bg-lilac text-paper",
  delivered: "bg-mist text-ink",
  cancelled: "bg-paper text-stone border-[1.5px] border-mist line-through",
};

export async function StatusChip({ status }: { status: string }) {
  const t = await getTranslations("admin.status");
  return (
    <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-meta whitespace-nowrap ${STATUS_STYLE[status] ?? ""}`}>
      {t(status as "new")}
    </span>
  );
}

export async function PaymentChip({ order }: { order: OrderRecord }) {
  const t = await getTranslations("admin.payment");
  if (order.paymentMethod === "cod") return <span className="text-meta text-stone">{t("cod")}</span>;
  const attention = order.paymentStatus === "awaiting_verification" && order.status !== "cancelled";
  return (
    <span className={`text-meta ${attention ? "font-medium text-hippo" : "text-stone"}`}>
      {attention ? t("awaiting_verification") : `${t("cliq")}: ${t(order.paymentStatus)}`}
    </span>
  );
}

/** One order as a tappable row (list and Today screen). */
export async function OrderRow({ order }: { order: OrderRecord }) {
  const locale = await getLocale();
  const t = await getTranslations("admin.orders");
  const items = order.items.reduce((n, i) => n + i.qty, 0);
  return (
    <li>
      <Link
        href={`/admin/orders/${order.id}`}
        className="grid grid-cols-[1fr_auto] items-start gap-x-4 gap-y-2 py-4 hover:bg-mist/50 md:grid-cols-[110px_1fr_auto_150px] md:px-2"
      >
        <span className="tabular order-1 font-medium" dir="ltr" style={{ textAlign: "start" }}>
          {orderLabel(order.number)}
        </span>
        <span className="order-2 justify-self-end md:order-4">
          <StatusChip status={order.status} />
        </span>
        <span className="order-3 min-w-0 md:order-2">
          <span className="block truncate">{order.customerName}</span>
          <span className="block text-meta text-stone">
            <bdi dir="ltr" className="tabular">{formatJordanMobile(order.phone)}</bdi>, {order.governorate}
          </span>
          <span className="mt-1 flex flex-wrap gap-x-4 text-meta">
            <span className="text-stone">{fmtDate(order.createdAt, locale)}</span>
            <PaymentChip order={order} />
          </span>
        </span>
        <span className="order-4 justify-self-end text-end md:order-3">
          <span className="tabular block">{formatPrice(order.total, locale as "en")}</span>
          <span className="block text-meta text-stone">{t("items", { count: items })}</span>
        </span>
      </Link>
    </li>
  );
}
