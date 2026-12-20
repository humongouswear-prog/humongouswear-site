import "server-only";
import { getDb, type Db } from "@/lib/db";
import { OutOfStockError, type OrderRecord, type PlaceOrderPayload, type PlacedOrder } from "./types";

type Row = Record<string, unknown>;

export function mapOrder(o: Row): OrderRecord {
  return {
    id: o.id as string,
    publicId: o.public_id as string,
    number: Number(o.number),
    status: o.status as OrderRecord["status"],
    paymentMethod: o.payment_method as OrderRecord["paymentMethod"],
    paymentStatus: o.payment_status as OrderRecord["paymentStatus"],
    cliqReference: (o.cliq_reference as string) ?? null,
    customerName: o.customer_name as string,
    phone: o.phone as string,
    email: (o.email as string) ?? null,
    governorate: o.governorate as string,
    area: o.area as string,
    address: o.address as string,
    notes: (o.notes as string) ?? null,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.delivery_fee),
    total: Number(o.total),
    locale: o.locale as OrderRecord["locale"],
    createdAt: new Date(o.created_at as string).toISOString(),
    items: ((o.items as Row[]) ?? []).map((i) => ({
      productName: i.product_name as string,
      colorName: i.color_name as string,
      size: i.size as string,
      unitPrice: Number(i.unit_price),
      qty: Number(i.qty),
    })),
  };
}

export const ORDER_SELECT = `
  select o.*, coalesce((select jsonb_agg(to_jsonb(i) order by i.product_name, i.size)
    from order_items i where i.order_id = o.id), '[]') as items
  from orders o`;

/** Calls place_order (one transaction: re-price, check and decrement stock, or roll back). */
export async function placeOrderInDb(p: PlaceOrderPayload, db?: Db): Promise<PlacedOrder> {
  db ??= await getDb();
  try {
    const rows = await db.query<{ r: { id: string; public_id: string; number: number } }>(
      "select place_order($1::text::jsonb, $2::text::jsonb) as r",
      [
        JSON.stringify({
          payment_method: p.payment,
          cliq_reference: p.cliqReference,
          cliq_proof_url: p.cliqProofUrl ?? "",
          customer_name: p.name,
          phone: p.phone,
          email: p.email,
          governorate: p.governorate,
          area: p.area,
          address: p.address,
          notes: p.notes,
          locale: p.locale,
        }),
        JSON.stringify(p.lines.map((l) => ({ variant_id: l.variantId, qty: l.qty }))),
      ],
    );
    const r = rows[0]!.r;
    return { id: r.id, publicId: r.public_id, number: Number(r.number) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const m = /OUT_OF_STOCK:([\w-]+)/.exec(msg);
    if (m) throw new OutOfStockError(m[1]!);
    // A malformed variant id (not a uuid) can only come from a stale or tampered bag.
    if (/invalid input syntax for type uuid/.test(msg)) throw new OutOfStockError("unknown");
    throw e;
  }
}

export async function getOrderByPublicId(publicId: string): Promise<OrderRecord | null> {
  const db = await getDb();
  const rows = await db.query<Row>(`${ORDER_SELECT} where o.public_id = $1`, [publicId]);
  return rows[0] ? mapOrder(rows[0]) : null;
}
