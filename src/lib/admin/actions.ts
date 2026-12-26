"use server";

import { revalidatePath } from "next/cache";
import { SIZE_ORDER } from "@/lib/data/types";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { getDb, type Db } from "@/lib/db";
import { uploadFile } from "@/lib/storage";
import { ADMIN_LOCALE_COOKIE } from "@/i18n/request";
import { site } from "@/lib/site";
import {
  devSignInAllowed,
  endSession,
  firstAdminEmail,
  isAdminEmail,
  requireAdmin,
  startDevSession,
  supabaseAuth,
  supabaseServer,
} from "./auth";
import { processImage } from "./images";

/** Every form action returns this. Keys point into messages "admin.*". */
export type ActionState = {
  ok?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  /** bumps on every result so client toasts re-announce */
  at?: number;
};

const done = (ok: string): ActionState => ({ ok, at: Date.now() });
const fail = (error: string, fieldErrors?: Record<string, string>): ActionState => ({ error, fieldErrors, at: Date.now() });

/** Storefront pages cache catalogue and settings: refresh everything after an edit. */
function refreshSite() {
  revalidatePath("/", "layout");
}

function zodErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const i of err.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

const str = (max: number) => z.string().trim().max(max);
const req = (max: number) => z.string().trim().min(1, "errors.required").max(max, "errors.required");
const money = z
  .string()
  .trim()
  .regex(/^\d{1,5}(\.\d{1,3})?$/, "errors.price")
  .transform(Number);
const uuid = z.uuid();

/* ───────────────────────── Session ───────────────────────── */

export async function sendMagicLink(_: ActionState, form: FormData): Promise<ActionState> {
  const email = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return fail("login.invalid");
  if (!supabaseAuth) return fail("login.failed");
  // Only admins get a link; everyone sees the same answer so the list can't be probed.
  if (await isAdminEmail(email.data)) {
    const { error } = await (await supabaseServer()).auth.signInWithOtp({
      email: email.data,
      options: { emailRedirectTo: `${site.url}/admin/auth/callback`, shouldCreateUser: true },
    });
    if (error) {
      console.error("[magic link]", error.message);
      return fail("login.failed");
    }
  }
  return done("login.sent");
}

export async function devSignIn() {
  if (!devSignInAllowed) redirect("/admin/login");
  const email = await firstAdminEmail();
  if (!email) redirect("/admin/login");
  await startDevSession(email);
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin/login");
}

export async function setAdminLocale(locale: "en" | "ar") {
  (await cookies()).set(ADMIN_LOCALE_COOKIE, locale === "ar" ? "ar" : "en", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}

/* ───────────────────────── Orders ───────────────────────── */

const NEXT: Record<string, string | undefined> = { new: "confirmed", confirmed: "out_for_delivery", out_for_delivery: "delivered" };

export async function advanceOrder(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z
    .object({ orderId: uuid, to: z.enum(["confirmed", "out_for_delivery", "delivered"]), note: str(300), override: z.string().optional() })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("errors.generic");
  const { orderId, to, note, override } = parsed.data;
  const db = await getDb();
  return db.tx(async (q) => {
    const [o] = await q.query<{ status: string; payment_method: string; payment_status: string }>(
      "select status::text, payment_method::text, payment_status::text from orders where id = $1 for update",
      [orderId],
    );
    if (!o) return fail("errors.generic");
    if (NEXT[o.status] !== to) return fail("errors.generic");
    // Brief §8: a CliQ order can't go out until paid, unless the owner overrides with a note.
    if (to === "out_for_delivery" && o.payment_method === "cliq" && o.payment_status !== "paid") {
      if (!override) return fail("order.cliqBlocked");
      if (!note) return fail("order.overrideNeedsNote", { note: "order.overrideNeedsNote" });
    }
    await q.query("update orders set status = $2::order_status, updated_at = now() where id = $1", [orderId, to]);
    await q.query("insert into order_events (order_id, status, note) values ($1, $2::order_status, $3)", [
      orderId,
      to,
      override && note ? `Sent before CliQ payment: ${note}` : note || null,
    ]);
    revalidatePath("/admin", "layout");
    return done("order.updated");
  });
}

export async function cancelOrder(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z.object({ orderId: uuid, note: str(300) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("errors.generic");
  const db = await getDb();
  try {
    await db.query("select cancel_order($1, $2)", [parsed.data.orderId, parsed.data.note || "Cancelled by admin"]);
  } catch {
    return fail("errors.generic");
  }
  revalidatePath("/admin", "layout");
  refreshSite(); // stock came back
  return done("order.updated");
}

export async function markCliqPaid(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = uuid.safeParse(form.get("orderId"));
  if (!id.success) return fail("errors.generic");
  const db = await getDb();
  await db.tx(async (q) => {
    const rows = await q.query(
      "update orders set payment_status = 'paid', updated_at = now() where id = $1 and payment_method = 'cliq' returning id",
      [id.data],
    );
    if (rows.length) await q.query("insert into order_events (order_id, note) values ($1, 'CliQ payment received')", [id.data]);
  });
  revalidatePath("/admin", "layout");
  return done("order.markedPaid");
}

/* ───────────────────────── Products ───────────────────────── */

const productInput = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "errors.slug").max(80, "errors.slug"),
  categoryId: z.uuid("errors.required"),
  sizeGuideId: z.union([z.literal(""), z.uuid()]),
  nameEn: req(120),
  nameAr: req(120),
  descriptionEn: str(2000),
  descriptionAr: str(2000),
  detailsEn: str(2000),
  detailsAr: str(2000),
  fitEn: str(1000),
  fitAr: str(1000),
  careEn: str(1000),
  careAr: str(1000),
  seoTitleEn: str(120),
  seoTitleAr: str(120),
  seoDescriptionEn: str(300),
  seoDescriptionAr: str(300),
  priceJod: money,
  compareAtJod: z.union([z.literal(""), money]),
  sort: z.coerce.number().int().min(-999).max(9999).default(0),
  isActive: z.string().optional(),
  isFeatured: z.string().optional(),
  madeInJordan: z.string().optional(),
});

export async function saveProduct(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const parsed = productInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("errors.generic", zodErrors(parsed.error));
  const p = parsed.data;
  const db = await getDb();
  const values = [
    p.slug, p.categoryId, p.sizeGuideId || null, p.nameEn, p.nameAr, p.descriptionEn, p.descriptionAr, p.detailsEn, p.detailsAr,
    p.fitEn, p.fitAr, p.careEn, p.careAr, p.seoTitleEn || null, p.seoTitleAr || null, p.seoDescriptionEn || null,
    p.seoDescriptionAr || null, p.priceJod, p.compareAtJod === "" ? null : p.compareAtJod, p.sort, Boolean(p.isActive), Boolean(p.isFeatured),
    Boolean(p.madeInJordan),
  ];
  const cols =
    "slug, category_id, size_guide_id, name_en, name_ar, description_en, description_ar, details_en, details_ar, fit_en, fit_ar, care_en, care_ar, seo_title_en, seo_title_ar, seo_description_en, seo_description_ar, price_jod, compare_at_jod, sort, is_active, is_featured, made_in_jordan";
  let newId: string | null = null;
  try {
    if (id) {
      if (!uuid.safeParse(id).success) return fail("errors.generic");
      const set = cols.split(", ").map((c, i) => `${c} = $${i + 2}`).join(", ");
      await db.query(`update products set ${set} where id = $1`, [id, ...values]);
    } else {
      const ph = values.map((_, i) => `$${i + 1}`).join(", ");
      const [row] = await db.query<{ id: string }>(`insert into products (${cols}) values (${ph}) returning id`, values);
      newId = row!.id;
    }
  } catch (e) {
    if (String(e).includes("products_slug_key")) return fail("errors.generic", { slug: "errors.slugTaken" });
    console.error(e);
    return fail("errors.generic");
  }
  refreshSite();
  revalidatePath("/admin", "layout");
  if (newId) redirect(`/admin/products/${newId}?created=1`);
  return done("product.saved");
}

export async function deleteProduct(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = uuid.safeParse(form.get("productId"));
  if (!id.success) return fail("errors.generic");
  const db = await getDb();
  const used = await db.query("select 1 from order_items i join variants v on v.id = i.variant_id where v.product_id = $1 limit 1", [id.data]);
  if (used.length) return fail("product.hasOrders");
  await db.tx(async (q) => {
    await q.query("delete from inventory_movements where variant_id in (select id from variants where product_id = $1)", [id.data]);
    await q.query("delete from products where id = $1", [id.data]);
  });
  refreshSite();
  redirect("/admin/products");
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "colour";

async function skuPrefix(q: Db, productId: string) {
  const [p] = await q.query<{ slug: string }>("select slug from products where id = $1", [productId]);
  return (p?.slug ?? "x")
    .split("-")
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

const colourInput = z.object({
  productId: uuid,
  colourId: z.union([z.literal(""), uuid]).optional(),
  nameEn: req(60),
  nameAr: req(60),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "errors.hex"),
  backPrint: z.string().trim().max(160).default(""),
  sort: z.coerce.number().int().min(0).max(999).default(0),
});

/** Creates or updates a colour. New colours get a stock 0 variant for each size in the product's size guide, else S/M/L. */
export async function saveColour(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = colourInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("errors.generic", zodErrors(parsed.error));
  const c = parsed.data;
  const db = await getDb();
  await db.tx(async (q) => {
    if (c.colourId) {
      await q.query("update product_colors set name_en = $2, name_ar = $3, hex = $4, sort = $5, back_print = $7 where id = $1 and product_id = $6", [
        c.colourId, c.nameEn, c.nameAr, c.hex.toUpperCase(), c.sort, c.productId, c.backPrint,
      ]);
      return;
    }
    const base = slugify(c.nameEn);
    const taken = new Set(
      (await q.query<{ slug: string }>("select slug from product_colors where product_id = $1", [c.productId])).map((r) => r.slug),
    );
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    const [row] = await q.query<{ id: string }>(
      "insert into product_colors (product_id, slug, name_en, name_ar, hex, sort, back_print) values ($1, $2, $3, $4, $5, $6, $7) returning id",
      [c.productId, slug, c.nameEn, c.nameAr, c.hex.toUpperCase(), c.sort, c.backPrint],
    );
    const prefix = await skuPrefix(q, c.productId);
    const [guide] = await q.query<{ rows: { size: string }[] }>(
      "select g.rows from products p join size_guides g on g.id = p.size_guide_id where p.id = $1",
      [c.productId],
    );
    const guideSizes = SIZE_ORDER.filter((s) => guide?.rows.some((r) => r.size === s));
    for (const size of guideSizes.length ? guideSizes : ["S", "M", "L"]) {
      let sku = `${prefix}-${slug.toUpperCase()}-${size}`;
      const clash = await q.query("select 1 from variants where sku = $1", [sku]);
      if (clash.length) sku = `${sku}-${row!.id.slice(0, 4).toUpperCase()}`;
      await q.query("insert into variants (product_id, color_id, size, sku, stock) values ($1, $2, $3, $4, 0)", [c.productId, row!.id, size, sku]);
    }
  });
  refreshSite();
  revalidatePath("/admin", "layout");
  return done("product.saved");
}

export async function deleteColour(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = uuid.safeParse(form.get("colourId"));
  if (!id.success) return fail("errors.generic");
  const db = await getDb();
  const used = await db.query("select 1 from order_items i join variants v on v.id = i.variant_id where v.color_id = $1 limit 1", [id.data]);
  if (used.length) return fail("product.colourHasOrders");
  await db.tx(async (q) => {
    await q.query("delete from inventory_movements where variant_id in (select id from variants where color_id = $1)", [id.data]);
    await q.query("delete from product_colors where id = $1", [id.data]);
  });
  refreshSite();
  revalidatePath("/admin", "layout");
  return done("product.saved");
}

const MAX_IMAGE = 10 * 1024 * 1024;

export async function uploadColourImages(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const ids = z.object({ productId: uuid, colourId: uuid }).safeParse(Object.fromEntries(form));
  if (!ids.success) return fail("errors.generic");
  const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length || files.some((f) => f.size > MAX_IMAGE || !f.type.startsWith("image/"))) return fail("errors.image");
  const db = await getDb();
  const [{ max } = { max: -1 }] = await db.query<{ max: number }>(
    "select coalesce(max(sort), -1)::int as max from product_images where color_id = $1",
    [ids.data.colourId],
  );
  let sort = Number(max);
  for (const f of files) {
    let processed: File;
    try {
      processed = await processImage(f, 2400);
    } catch {
      return fail("errors.image");
    }
    const url = await uploadFile("product-images", processed);
    await db.query("insert into product_images (product_id, color_id, url, sort) values ($1, $2, $3, $4)", [
      ids.data.productId,
      ids.data.colourId,
      url,
      ++sort,
    ]);
  }
  refreshSite();
  revalidatePath("/admin", "layout");
  return done("product.saved");
}

export async function reorderImages(colourId: string, orderedIds: string[]) {
  await requireAdmin();
  const parsed = z.object({ colourId: uuid, ids: z.array(uuid).max(50) }).safeParse({ colourId, ids: orderedIds });
  if (!parsed.success) return;
  const db = await getDb();
  await db.tx(async (q) => {
    for (const [i, id] of parsed.data.ids.entries()) {
      await q.query("update product_images set sort = $3 where id = $1 and color_id = $2", [id, parsed.data.colourId, i]);
    }
  });
  refreshSite();
  revalidatePath("/admin", "layout");
}

export async function updateImageAlt(imageId: string, altEn: string, altAr: string) {
  await requireAdmin();
  const parsed = z.object({ id: uuid, en: str(200), ar: str(200) }).safeParse({ id: imageId, en: altEn, ar: altAr });
  if (!parsed.success) return;
  const db = await getDb();
  await db.query("update product_images set alt_en = $2, alt_ar = $3 where id = $1", [parsed.data.id, parsed.data.en, parsed.data.ar]);
  refreshSite();
}

export async function deleteImage(imageId: string) {
  await requireAdmin();
  const id = uuid.safeParse(imageId);
  if (!id.success) return;
  const db = await getDb();
  await db.query("delete from product_images where id = $1", [id.data]);
  refreshSite();
  revalidatePath("/admin", "layout");
}

/* ───────────────────────── Inventory ───────────────────────── */

const stockInput = z.object({
  reason: z.enum(["restock", "damage", "correction"]),
  changes: z.array(z.object({ variantId: uuid, stock: z.number().int().min(0, "errors.stock").max(99999) })).min(1).max(500),
});

/** Sets stock to new absolute numbers and logs each difference as a movement. */
export async function saveStock(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const changes: { variantId: string; stock: number }[] = [];
  for (const [k, v] of form.entries()) {
    if (!k.startsWith("stock:")) continue;
    const n = String(v).trim();
    if (n === "") continue;
    if (!/^\d+$/.test(n)) return fail("errors.stock");
    changes.push({ variantId: k.slice(6), stock: Number(n) });
  }
  const parsed = stockInput.safeParse({ reason: form.get("reason"), changes });
  if (!parsed.success) return fail(changes.length ? "errors.stock" : "inventory.noChange");
  const db = await getDb();
  const changed = await db.tx(async (q) => {
    let n = 0;
    for (const c of parsed.data.changes) {
      const [cur] = await q.query<{ stock: number }>("select stock from variants where id = $1 for update", [c.variantId]);
      if (!cur || Number(cur.stock) === c.stock) continue;
      await q.query("update variants set stock = $2 where id = $1", [c.variantId, c.stock]);
      await q.query("insert into inventory_movements (variant_id, delta, reason) values ($1, $2, $3)", [
        c.variantId,
        c.stock - Number(cur.stock),
        parsed.data.reason,
      ]);
      n++;
    }
    return n;
  });
  if (!changed) return done("inventory.noChange");
  refreshSite();
  revalidatePath("/admin", "layout");
  return done("inventory.saved");
}

/* ───────────────────────── Categories ───────────────────────── */

export async function saveCategory(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z
    .object({
      id: z.union([z.literal(""), uuid]),
      slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "errors.slug").max(60),
      nameEn: req(60),
      nameAr: req(60),
      sort: z.coerce.number().int().min(0).max(999).default(0),
      isActive: z.string().optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("errors.generic", zodErrors(parsed.error));
  const c = parsed.data;
  const db = await getDb();
  try {
    if (c.id) {
      await db.query("update categories set slug = $2, name_en = $3, name_ar = $4, sort = $5, is_active = $6 where id = $1", [
        c.id, c.slug, c.nameEn, c.nameAr, c.sort, Boolean(c.isActive),
      ]);
    } else {
      await db.query("insert into categories (slug, name_en, name_ar, sort, is_active) values ($1, $2, $3, $4, $5)", [
        c.slug, c.nameEn, c.nameAr, c.sort, Boolean(c.isActive),
      ]);
    }
  } catch (e) {
    if (String(e).includes("categories_slug_key")) return fail("errors.generic", { slug: "errors.slugTaken" });
    return fail("errors.generic");
  }
  refreshSite();
  revalidatePath("/admin", "layout");
  return done("categories.saved");
}

/* ───────────────────────── Settings & homepage ───────────────────────── */

async function putSetting(key: string, value: unknown) {
  const db = await getDb();
  await db.query("insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value", [
    key,
    JSON.stringify(value),
  ]);
}

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z
    .object({
      whatsapp: z.string().trim().regex(/^962\d{9}$/, "errors.whatsapp"),
      cliqAlias: req(40),
      fee: money,
      feeAmman: money,
      etaEn: req(60),
      etaAr: req(60),
      announcementOn: z.string().optional(),
      announcementEn: str(140),
      announcementAr: str(140),
    })
    .safeParse({ ...Object.fromEntries(form), whatsapp: String(form.get("whatsapp") ?? "").replace(/[\s+-]/g, "") });
  if (!parsed.success) return fail("errors.generic", zodErrors(parsed.error));
  const s = parsed.data;
  await putSetting("whatsapp", s.whatsapp);
  await putSetting("cliq_alias", s.cliqAlias);
  await putSetting("delivery_fee", s.fee);
  await putSetting("delivery_fee_amman", s.feeAmman);
  await putSetting("delivery_eta", { en: s.etaEn, ar: s.etaAr });
  await putSetting("announcement", {
    enabled: Boolean(s.announcementOn),
    text: s.announcementEn || s.announcementAr ? { en: s.announcementEn, ar: s.announcementAr || s.announcementEn } : null,
  });
  refreshSite();
  return done("settings.saved");
}

export async function saveHomepage(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const db = await getDb();
  const [row] = await db.query<{ value: Record<string, unknown> }>("select value from settings where key = 'homepage'");
  const home: Record<string, unknown> = { ...(row?.value ?? {}) };
  const featured = String(form.get("featuredSlug") ?? "");
  if (featured) home.featuredSlug = featured;
  for (const slot of ["heroImage", "storyImage"] as const) {
    const altEn = String(form.get(`${slot}AltEn`) ?? "").slice(0, 200);
    const altAr = String(form.get(`${slot}AltAr`) ?? "").slice(0, 200);
    const file = form.get(slot);
    if (form.get(`${slot}Remove`)) home[slot] = null;
    else if (file instanceof File && file.size > 0) {
      if (file.size > MAX_IMAGE || !file.type.startsWith("image/")) return fail("errors.image", { [slot]: "errors.image" });
      try {
        const url = await uploadFile("product-images", await processImage(file, slot === "heroImage" ? 3200 : 2400));
        home[slot] = { url, alt: { en: altEn, ar: altAr } };
      } catch {
        return fail("errors.image", { [slot]: "errors.image" });
      }
    } else if (home[slot]) {
      home[slot] = { ...(home[slot] as object), alt: { en: altEn, ar: altAr } };
    }
  }
  await putSetting("homepage", home);
  refreshSite();
  return done("homepage.saved");
}

/* ───────────────────────── Instagram fallback ───────────────────────── */

export async function addInstagramPost(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = z
    .object({
      permalink: z.string().trim().regex(/^https:\/\/(www\.)?instagram\.com\/[\w./?=&-]+$/, "errors.url").max(300),
      caption: str(300),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail("errors.generic", zodErrors(parsed.error));
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_IMAGE || !file.type.startsWith("image/")) {
    return fail("errors.image", { image: "errors.image" });
  }
  const db = await getDb();
  const [{ n } = { n: 0 }] = await db.query<{ n: number }>("select count(*)::int as n from instagram_posts");
  if (Number(n) >= 9) return fail("instagram.full");
  let url: string;
  try {
    url = await uploadFile("product-images", await processImage(file, 1080));
  } catch {
    return fail("errors.image", { image: "errors.image" });
  }
  await db.query(
    "insert into instagram_posts (permalink, image_url, caption, sort) values ($1, $2, $3, (select coalesce(max(sort), -1) + 1 from instagram_posts))",
    [parsed.data.permalink, url, parsed.data.caption || null],
  );
  refreshSite();
  revalidatePath("/admin", "layout");
  return done("instagram.added");
}

export async function removeInstagramPost(id: string) {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return;
  const db = await getDb();
  await db.query("delete from instagram_posts where id = $1", [id]);
  refreshSite();
  revalidatePath("/admin", "layout");
}

export async function moveInstagramPost(id: string, dir: -1 | 1) {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return;
  const db = await getDb();
  await db.tx(async (q) => {
    const rows = await q.query<{ id: string }>("select id from instagram_posts order by sort, id");
    const ids = rows.map((r) => r.id);
    const i = ids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    for (const [k, v] of ids.entries()) await q.query("update instagram_posts set sort = $2 where id = $1", [v, k]);
  });
  refreshSite();
  revalidatePath("/admin", "layout");
}

/* ───────────────────────── Contact messages ───────────────────────── */

export async function setMessageHandled(id: string, handled: boolean) {
  await requireAdmin();
  if (!uuid.safeParse(id).success) return;
  const db = await getDb();
  await db.query("update contact_messages set handled = $2 where id = $1", [id, handled]);
  revalidatePath("/admin", "layout");
}

/** Approve (or un-approve) one Arabic string, and keep the owner's preferred wording if given. */
export async function saveCopyReview(key: string, approved: boolean, note?: string): Promise<{ ok: boolean }> {
  await requireAdmin();
  const { arabicText } = await import("./copy");
  const parsed = z.object({ key: z.string().max(200), note: z.string().max(2000).optional() }).safeParse({ key, note });
  const text = parsed.success ? arabicText(parsed.data.key) : undefined;
  if (!parsed.success || text === undefined) return { ok: false };
  const db = await getDb();
  await db.query(
    `insert into copy_reviews (key, ar_text, approved, note, updated_at) values ($1, $2, $3, coalesce($4, ''), now())
     on conflict (key) do update set ar_text = excluded.ar_text, approved = excluded.approved,
       note = coalesce($4, copy_reviews.note), updated_at = now()`,
    [parsed.data.key, text, Boolean(approved), parsed.data.note?.trim() ?? null],
  );
  return { ok: true };
}
