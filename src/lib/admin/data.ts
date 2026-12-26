import { getLocale } from "next-intl/server";
import "server-only";
import { getDb } from "@/lib/db";
import { ORDER_SELECT, mapOrder } from "@/lib/orders/store";
import type { OrderRecord } from "@/lib/orders/types";
import { SIZE_ORDER, type Size } from "@/lib/data/types";

type Row = Record<string, unknown>;
const TZ = "Asia/Amman";

export const ORDER_STATUSES = ["new", "confirmed", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type LowStockRow = { variantId: string; productId: string; product: string; color: string; hex: string; size: string; stock: number };

/* ───────────────────────── Today ───────────────────────── */

export async function getToday() {
  const db = await getDb();
  const [stats] = await db.query<{ revenue: string; orders: number }>(
    `select coalesce(sum(total), 0) as revenue, count(*)::int as orders from orders
     where status <> 'cancelled' and (created_at at time zone '${TZ}')::date = (now() at time zone '${TZ}')::date`,
  );
  const newOrders = (await db.query<Row>(`${ORDER_SELECT} where o.status = 'new' order by o.created_at desc limit 20`)).map(mapOrder);
  const cliq = (
    await db.query<Row>(
      `${ORDER_SELECT} where o.payment_method = 'cliq' and o.payment_status = 'awaiting_verification'
       and o.status <> 'cancelled' order by o.created_at limit 20`,
    )
  ).map(mapOrder);
  const low = await lowStock();
  return { revenue: Number(stats?.revenue ?? 0), ordersToday: stats?.orders ?? 0, newOrders, cliq, low };
}

/** Admin lists show product and colour names in the admin's chosen language. */
async function nameCol() {
  return (await getLocale()) === "ar" ? "name_ar" : "name_en";
}

export async function lowStock(): Promise<LowStockRow[]> {
  const db = await getDb();
  const n = await nameCol();
  const rows = await db.query<Row>(
    `select v.id, v.size, v.stock, p.id as product_id, p.${n} as name_en, pc.${n} as color, pc.hex
     from variants v join products p on p.id = v.product_id join product_colors pc on pc.id = v.color_id
     where v.is_active and p.is_active and v.stock <= 3
     order by v.stock, p.sort, pc.sort`,
  );
  return rows
    .map((r) => ({
      variantId: r.id as string,
      productId: r.product_id as string,
      product: r.name_en as string,
      color: r.color as string,
      hex: r.hex as string,
      size: r.size as string,
      stock: Number(r.stock),
    }))
    .sort((a, b) => a.stock - b.stock || SIZE_ORDER.indexOf(a.size as Size) - SIZE_ORDER.indexOf(b.size as Size));
}

/* ───────────────────────── Orders ───────────────────────── */

export async function listOrders({ status, q }: { status?: string; q?: string }): Promise<OrderRecord[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: unknown[] = [];
  if (status && (ORDER_STATUSES as readonly string[]).includes(status)) {
    params.push(status);
    where.push(`o.status = $${params.length}::order_status`);
  }
  const term = (q ?? "").trim();
  if (term) {
    const digits = term.replace(/[^\d٠-٩]/g, "").replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660));
    const parts: string[] = [];
    if (/^(hum-?)?\d{1,7}$/i.test(term.replace(/\s/g, ""))) {
      params.push(Number(digits));
      parts.push(`o.number = $${params.length}`);
    }
    if (digits.length >= 4) {
      // Phones are stored as +9627XXXXXXXX; match on the last digits the owner typed.
      params.push(`%${digits.replace(/^0/, "")}%`);
      parts.push(`o.phone like $${params.length}`);
    }
    params.push(`%${term}%`);
    parts.push(`o.customer_name ilike $${params.length}`);
    where.push(`(${parts.join(" or ")})`);
  }
  const rows = await db.query<Row>(
    `${ORDER_SELECT} ${where.length ? `where ${where.join(" and ")}` : ""} order by o.created_at desc limit 200`,
    params,
  );
  return rows.map(mapOrder);
}

export type OrderEvent = { status: OrderStatus | null; note: string | null; createdAt: string };

export async function getOrderAdmin(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getDb();
  const rows = await db.query<Row>(`${ORDER_SELECT} where o.id = $1`, [id]);
  if (!rows[0]) return null;
  const events = await db.query<Row>("select status, note, created_at from order_events where order_id = $1 order by created_at", [id]);
  return {
    order: mapOrder(rows[0]),
    cliqProofKey: (rows[0].cliq_proof_url as string) || null,
    events: events.map((e) => ({
      status: (e.status as OrderStatus) ?? null,
      note: (e.note as string) ?? null,
      createdAt: new Date(e.created_at as string).toISOString(),
    })),
  };
}

export async function orderCounts(): Promise<Record<string, number>> {
  const db = await getDb();
  const rows = await db.query<{ status: string; n: number }>("select status::text, count(*)::int as n from orders group by 1");
  return Object.fromEntries(rows.map((r) => [r.status, r.n]));
}

/* ───────────────────────── Catalogue (all rows, including hidden) ───────────────────────── */

export async function listProductsAdmin() {
  const db = await getDb();
  const rows = await db.query<Row>(
    `select p.id, p.slug, p.name_en, p.name_ar, p.price_jod, p.is_active, p.is_featured, c.name_en as category,
      (select coalesce(sum(stock), 0) from variants v where v.product_id = p.id and v.is_active)::int as stock,
      (select count(*) from product_colors pc where pc.product_id = p.id)::int as colours,
      (select jsonb_agg(hex order by sort) from product_colors pc where pc.product_id = p.id) as hexes,
      (select url from product_images i where i.product_id = p.id order by i.sort limit 1) as image
     from products p join categories c on c.id = p.category_id order by p.sort, p.created_at`,
  );
  return rows.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    name: { en: r.name_en as string, ar: r.name_ar as string },
    priceJod: Number(r.price_jod),
    isActive: Boolean(r.is_active),
    isFeatured: Boolean(r.is_featured),
    category: r.category as string,
    stock: Number(r.stock),
    colours: Number(r.colours),
    hexes: (r.hexes as string[]) ?? [],
    image: (r.image as string) ?? null,
  }));
}

export type AdminColour = {
  id: string;
  slug: string;
  nameEn: string;
  nameAr: string;
  hex: string;
  backPrint: string;
  sort: number;
  images: { id: string; url: string; altEn: string; altAr: string; sort: number }[];
};

export async function getProductAdmin(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getDb();
  const [p] = await db.query<Row>("select * from products where id = $1", [id]);
  if (!p) return null;
  const colours = await db.query<Row>("select * from product_colors where product_id = $1 order by sort, name_en", [id]);
  const images = await db.query<Row>("select * from product_images where product_id = $1 order by sort", [id]);
  return {
    product: {
      id: p.id as string,
      slug: p.slug as string,
      categoryId: p.category_id as string,
      sizeGuideId: (p.size_guide_id as string) ?? "",
      nameEn: p.name_en as string,
      nameAr: p.name_ar as string,
      descriptionEn: p.description_en as string,
      descriptionAr: p.description_ar as string,
      detailsEn: p.details_en as string,
      detailsAr: p.details_ar as string,
      fitEn: p.fit_en as string,
      fitAr: p.fit_ar as string,
      careEn: p.care_en as string,
      careAr: p.care_ar as string,
      seoTitleEn: (p.seo_title_en as string) ?? "",
      seoTitleAr: (p.seo_title_ar as string) ?? "",
      seoDescriptionEn: (p.seo_description_en as string) ?? "",
      seoDescriptionAr: (p.seo_description_ar as string) ?? "",
      priceJod: Number(p.price_jod),
      compareAtJod: p.compare_at_jod == null ? null : Number(p.compare_at_jod),
      isActive: Boolean(p.is_active),
      isFeatured: Boolean(p.is_featured),
      madeInJordan: p.made_in_jordan !== false,
      sort: Number(p.sort),
    },
    colours: colours.map(
      (c): AdminColour => ({
        id: c.id as string,
        slug: c.slug as string,
        nameEn: c.name_en as string,
        nameAr: c.name_ar as string,
        hex: c.hex as string,
        backPrint: (c.back_print as string) ?? "",
        sort: Number(c.sort),
        images: images
          .filter((i) => i.color_id === c.id)
          .map((i) => ({ id: i.id as string, url: i.url as string, altEn: i.alt_en as string, altAr: i.alt_ar as string, sort: Number(i.sort) })),
      }),
    ),
  };
}
export type ProductAdmin = NonNullable<Awaited<ReturnType<typeof getProductAdmin>>>;

export async function listCategories() {
  const db = await getDb();
  const rows = await db.query<Row>(
    `select c.*, (select count(*) from products p where p.category_id = c.id)::int as products from categories c order by c.sort, c.name_en`,
  );
  return rows.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    nameEn: r.name_en as string,
    nameAr: r.name_ar as string,
    sort: Number(r.sort),
    isActive: Boolean(r.is_active),
    products: Number(r.products),
  }));
}

export async function listSizeGuides() {
  const db = await getDb();
  return db.query<{ id: string; name: string }>("select id, name from size_guides order by name");
}

/* ───────────────────────── Inventory ───────────────────────── */

export type InventoryProduct = {
  id: string;
  name: string;
  isActive: boolean;
  sizes: string[];
  colours: { id: string; name: string; hex: string; variants: Record<string, { id: string; sku: string; stock: number }> }[];
};

export async function getInventory(): Promise<InventoryProduct[]> {
  const db = await getDb();
  const n = await nameCol();
  const rows = await db.query<Row>(
    `select p.id as pid, p.${n} as name_en, p.is_active, pc.id as cid, pc.${n} as cname, pc.hex, v.id as vid, v.sku, v.size, v.stock
     from products p join product_colors pc on pc.product_id = p.id join variants v on v.color_id = pc.id
     order by p.sort, p.created_at, pc.sort, pc.name_en`,
  );
  const products = new Map<string, InventoryProduct>();
  for (const r of rows) {
    const pid = r.pid as string;
    let p = products.get(pid);
    if (!p) {
      p = { id: pid, name: r.name_en as string, isActive: Boolean(r.is_active), sizes: [], colours: [] };
      products.set(pid, p);
    }
    let c = p.colours.find((x) => x.id === r.cid);
    if (!c) {
      c = { id: r.cid as string, name: r.cname as string, hex: r.hex as string, variants: {} };
      p.colours.push(c);
    }
    const size = r.size as string;
    c.variants[size] = { id: r.vid as string, sku: r.sku as string, stock: Number(r.stock) };
    if (!p.sizes.includes(size)) p.sizes.push(size);
  }
  for (const p of products.values()) p.sizes.sort((a, b) => SIZE_ORDER.indexOf(a as Size) - SIZE_ORDER.indexOf(b as Size));
  return [...products.values()];
}

export async function recentMovements(limit = 15) {
  const db = await getDb();
  const rows = await db.query<Row>(
    `select m.delta, m.reason, m.created_at, v.sku, o.number
     from inventory_movements m join variants v on v.id = m.variant_id left join orders o on o.id = m.order_id
     order by m.created_at desc limit $1`,
    [limit],
  );
  return rows.map((r) => ({
    delta: Number(r.delta),
    reason: r.reason as string,
    createdAt: new Date(r.created_at as string).toISOString(),
    sku: r.sku as string,
    orderNumber: r.number == null ? null : Number(r.number),
  }));
}

export async function listInstagramAdmin() {
  const db = await getDb();
  return db.query<{ id: string; permalink: string; image_url: string; caption: string | null; sort: number }>(
    "select * from instagram_posts order by sort, id",
  );
}

/* ───────────────────────── Contact messages ───────────────────────── */

export type ContactMessage = { id: string; name: string; contact: string; message: string; createdAt: string; handled: boolean };

export async function listMessages(): Promise<ContactMessage[]> {
  const db = await getDb();
  const rows = await db.query<Row>(
    "select id, name, contact, message, created_at, handled from contact_messages order by handled, created_at desc limit 200",
  );
  return rows.map((r) => ({
    id: r.id as string,
    name: r.name as string,
    contact: r.contact as string,
    message: r.message as string,
    createdAt: new Date(r.created_at as string).toISOString(),
    handled: Boolean(r.handled),
  }));
}

export async function openMessageCount(): Promise<number> {
  const db = await getDb();
  const [r] = await db.query<{ n: number }>("select count(*)::int as n from contact_messages where not handled");
  return Number(r?.n ?? 0);
}
