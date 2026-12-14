import "server-only";
import { formatPrice } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";
import { formatJordanMobile } from "./phone";
import { escHtml as esc, sendOwnerEmail } from "@/lib/email";
import { orderLabel, type OrderRecord } from "./types";

/** Emails the owner about a new order via Resend. Without RESEND_API_KEY it logs instead. */
export async function notifyOwnerOfOrder(order: OrderRecord, siteUrl: string) {
  const label = orderLabel(order.number);
  const customerWa = waLink(
    `Hi ${order.customerName}, your Humongous order ${label} is confirmed and will arrive within 1–3 days.`,
    order.phone.replace(/^\+/, ""),
  );
  const price = (n: number) => formatPrice(n, "en");
  const rows = order.items
    .map((i) => `<tr><td>${esc(i.productName)} – ${esc(i.colorName)} – ${esc(i.size)}</td><td>× ${i.qty}</td><td>${price(i.unitPrice * i.qty)}</td></tr>`)
    .join("");
  const payment =
    order.paymentMethod === "cliq"
      ? `CliQ, awaiting your verification${order.cliqReference ? ` (reference: ${esc(order.cliqReference)})` : ""}`
      : `Cash on delivery: collect ${price(order.total)}`;

  const html = `
    <h2 style="font-weight:300">New order ${label}</h2>
    <p><strong>${esc(order.customerName)}</strong><br>${formatJordanMobile(order.phone)}${order.email ? `<br>${esc(order.email)}` : ""}</p>
    <p>${esc(order.governorate)}, ${esc(order.area)}<br>${esc(order.address)}${order.notes ? `<br>Notes: ${esc(order.notes)}` : ""}</p>
    <table cellpadding="6" style="border-collapse:collapse">${rows}
      <tr><td>Delivery</td><td></td><td>${price(order.deliveryFee)}</td></tr>
      <tr><td><strong>Total</strong></td><td></td><td><strong>${price(order.total)}</strong></td></tr></table>
    <p>Payment: ${payment}</p>
    <p><a href="${customerWa}">WhatsApp ${esc(order.customerName)}</a> · <a href="${siteUrl}/admin">Open the admin</a></p>`;

  await sendOwnerEmail({
    subject: `New order ${label}, ${price(order.total)}, ${order.paymentMethod === "cliq" ? "CliQ" : "cash on delivery"}`,
    html,
    replyTo: order.email ?? undefined,
  });
}
