import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Hippo } from "@/components/brand/Hippo";
import { PrintButton } from "@/components/admin/PrintButton";
import { requireAdmin } from "@/lib/admin/auth";
import { getOrderAdmin } from "@/lib/admin/data";
import { formatPrice } from "@/lib/format";
import { formatJordanMobile } from "@/lib/orders/phone";
import { orderLabel } from "@/lib/orders/types";

export const metadata = { title: "Packing slip" };

/** A6 packing slip / delivery label (brief §9). Prints in the customer's language for the driver. */
export default async function Slip({ params }: PageProps<"/admin/orders/[id]/slip">) {
  await requireAdmin();
  const { id } = await params;
  const data = await getOrderAdmin(id);
  if (!data) notFound();
  const { order } = data;
  const t = await getTranslations("admin.slip");
  const price = (n: number) => formatPrice(n, "en");
  return (
    <main className="slip mx-auto my-6 flex w-[105mm] flex-col border border-mist p-[7mm] print:my-0 print:border-0">
      <style>{`@page { size: A6; margin: 0 } @media print { .no-print { display: none } body { margin: 0 } }`}</style>
      <div className="flex items-end justify-between">
        <div className="w-fit overflow-hidden" aria-hidden="true">
          <Hippo variant="flat" className="block h-8 w-auto" />
        </div>
        <p className="tabular text-[22px] font-medium" dir="ltr">{orderLabel(order.number)}</p>
      </div>
      <hr className="waterline" />
      <p className="mt-4 text-[20px] leading-tight font-medium">{order.customerName}</p>
      <p className="tabular text-[18px]" dir="ltr" style={{ textAlign: "start" }}>{formatJordanMobile(order.phone)}</p>
      <p className="mt-3 text-[15px] leading-snug">
        <strong className="font-medium">{order.governorate}</strong>, <bdi>{order.area}</bdi>
        <br />
        {order.address}
      </p>
      {order.notes && <p className="mt-2 text-[13px]">{t("notes")}: {order.notes}</p>}
      <p className="mt-4 border-y-[1.5px] border-ink py-2 text-center text-[18px] font-medium">
        {order.paymentMethod === "cod" ? t("collect", { amount: price(order.total) }) : order.paymentStatus === "paid" ? t("paid") : t("unpaid")}
      </p>
      <p className="mt-3 text-[12px] text-stone">{t("items")}</p>
      <ul className="text-[13px]">
        {order.items.map((i, n) => (
          <li key={n}>
            {i.qty} × <bdi>{i.productName}</bdi>, <bdi>{i.colorName}</bdi>, {i.size}
          </li>
        ))}
      </ul>
      <div className="no-print mt-6">
        <PrintButton label={t("print")} />
      </div>
    </main>
  );
}
