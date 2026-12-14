import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { WhatsAppIcon } from "@/components/brand/icons";
import { OrderActions } from "@/components/admin/OrderActions";
import { PaymentChip, StatusChip } from "@/components/admin/OrderBits";
import { getOrderAdmin, ORDER_STATUSES } from "@/lib/admin/data";
import { fmtDate } from "@/lib/admin/format";
import { getSettings } from "@/lib/data/settings";
import { formatPrice } from "@/lib/format";
import { formatJordanMobile } from "@/lib/orders/phone";
import { orderLabel } from "@/lib/orders/types";
import { privateFileUrl } from "@/lib/storage";
import { waLink } from "@/lib/whatsapp";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[id]">) {
  const data = await getOrderAdmin((await params).id);
  return { title: data ? orderLabel(data.order.number) : "Order" };
}

export default async function OrderDetail({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const data = await getOrderAdmin(id);
  if (!data) notFound();
  const { order, events, cliqProofKey } = data;
  const [t, locale, settings] = await Promise.all([getTranslations("admin"), getLocale(), getSettings()]);
  // The customer's message is in the language they ordered in.
  const tc = await getTranslations({ locale: order.locale, namespace: "customerMessages" });
  const label = orderLabel(order.number);
  const price = (n: number) => formatPrice(n, locale as "en");
  const firstName = order.customerName.split(" ")[0] ?? order.customerName;
  const waKey = order.status === "out_for_delivery" ? "outForDelivery" : order.paymentMethod === "cliq" && order.paymentStatus === "paid" && order.status === "new" ? "cliqReceived" : "confirmed";
  const waMessage = tc(waKey, { name: firstName, number: label, eta: settings.deliveryEta[order.locale] });
  const proofUrl = cliqProofKey ? await privateFileUrl("cliq-proofs", cliqProofKey) : null;
  const reached = new Set(events.map((e) => e.status).filter(Boolean));
  const steps = ORDER_STATUSES.filter((s) => s !== "cancelled");

  return (
    <>
      <Link href="/admin/orders" className="link inline-flex min-h-11 items-center text-meta">
        {t("order.back")}
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="tabular text-h2 font-extralight" dir="ltr">{label}</h1>
        <StatusChip status={order.status} />
      </div>
      <p className="mt-1 text-stone">{t("order.placed", { date: fmtDate(order.createdAt, locale) })}</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-10">
          {/* Who and where: the things the owner needs on the phone */}
          <section>
            <h2 className="text-h5 font-medium">{t("order.customer")}</h2>
            <p className="mt-2 text-lead">{order.customerName}</p>
            <p className="tabular" dir="ltr" style={{ textAlign: "start" }}>{formatJordanMobile(order.phone)}</p>
            {order.email && <p className="text-stone" dir="ltr" style={{ textAlign: "start" }}>{order.email}</p>}
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={waLink(waMessage, order.phone.replace(/^\+/, ""))} target="_blank" rel="noopener" className="btn btn-primary">
                <WhatsAppIcon className="size-5" />
                {t("order.whatsapp")}
              </a>
              <a href={`tel:${order.phone}`} className="btn btn-secondary">
                {t("order.call")}
              </a>
            </div>
          </section>

          <section>
            <h2 className="text-h5 font-medium">{t("order.delivery")}</h2>
            <p className="mt-2">
              {order.governorate}, <bdi>{order.area}</bdi>
              <br />
              <bdi>{order.address}</bdi>
            </p>
            {order.notes && (
              <p className="mt-3 border-s-[3px] border-mist ps-4 text-stone">
                <span className="sr-only">{t("order.notes")}: </span>
                {order.notes}
              </p>
            )}
            <Link href={`/admin/orders/${order.id}/slip`} target="_blank" className="link mt-4 inline-flex min-h-11 items-center">
              {t("order.slip")}
            </Link>
          </section>

          <section>
            <h2 className="text-h5 font-medium">{t("order.items")}</h2>
            <ul className="mt-3 divide-y divide-mist border-y border-mist">
              {order.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-4 py-3">
                  <span>
                    <bdi>{i.productName}</bdi>, <bdi>{i.colorName}</bdi>, {i.size}
                    <span className="tabular ms-2 text-stone">× {i.qty}</span>
                  </span>
                  <span className="tabular whitespace-nowrap">{price(i.unitPrice * i.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="tabular mt-4 space-y-1">
              <div className="flex justify-between"><dt className="text-stone">{t("order.subtotal")}</dt><dd>{price(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-stone">{t("order.deliveryFee")}</dt><dd>{price(order.deliveryFee)}</dd></div>
              <div className="flex justify-between border-t-[1.5px] border-ink pt-2 text-lead font-medium">
                <dt>{order.paymentMethod === "cod" && order.status !== "cancelled" ? t("order.collect") : t("order.total")}</dt>
                <dd>{price(order.total)}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="flex flex-col gap-10">
          <section>
            <h2 className="text-h5 font-medium">{t("order.payment")}</h2>
            <p className="mt-2"><PaymentChip order={order} /></p>
            {order.paymentMethod === "cliq" && (
              <>
                <p className="mt-2 text-meta">{order.cliqReference ? t("order.reference", { ref: order.cliqReference }) : t("order.noReference")}</p>
                <p className="mt-4 text-meta text-stone">{t("order.proof")}</p>
                {proofUrl ? (
                  <a href={proofUrl} target="_blank" rel="noopener" className="mt-2 block w-40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={proofUrl} alt={t("order.proof")} className="max-h-64 w-full rounded-[10px] border border-mist object-contain" />
                  </a>
                ) : (
                  <p className="text-meta">{t("order.noProof")}</p>
                )}
              </>
            )}
          </section>

          <section>
            <h2 className="text-h5 font-medium">{t("order.progress")}</h2>
            <ol className="mt-3 flex flex-col gap-2">
              {steps.map((s) => {
                const isDone = reached.has(s) || ORDER_STATUSES.indexOf(order.status) >= ORDER_STATUSES.indexOf(s) && order.status !== "cancelled";
                return (
                  <li key={s} className={`flex items-center gap-3 ${isDone ? "" : "text-stone"}`}>
                    <span className={`size-3 rounded-full ${isDone ? "bg-hippo" : "border-[1.5px] border-mist"}`} aria-hidden="true" />
                    {t(`status.${s}`)}
                  </li>
                );
              })}
            </ol>
            <div className="mt-6">
              <OrderActions
                orderId={order.id}
                label={label}
                status={order.status}
                cliqUnpaid={order.paymentMethod === "cliq" && order.paymentStatus !== "paid"}
              />
            </div>
          </section>

          <section>
            <h2 className="text-h5 font-medium">{t("order.history")}</h2>
            <ol className="mt-3 flex flex-col gap-3 text-meta">
              {events.map((e, i) => (
                <li key={i}>
                  <span className="text-stone">{fmtDate(e.createdAt, locale)}</span>
                  <br />
                  {e.status ? t(`status.${e.status}`) : null}
                  {e.status && e.note ? ": " : null}
                  {e.note}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}
