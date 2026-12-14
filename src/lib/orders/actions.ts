"use server";

import { previewMode } from "@/lib/db";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAllProducts } from "@/lib/data/catalog";
import { getSettings } from "@/lib/data/settings";
import { site } from "@/lib/site";
import { orderInput } from "./schema";
import { rateLimit } from "./rate-limit";
import { notifyOwnerOfOrder } from "./notify";
import { getOrderByPublicId, placeOrderInDb } from "./store";
import { IMAGE_TYPES, uploadFile } from "@/lib/storage";
import { OutOfStockError } from "./types";

/* ───────────────────────── Bag snapshot ───────────────────────── */

export type BagItem = {
  variantId: string;
  productSlug: string;
  name: string;
  colorSlug: string;
  colorName: string;
  hex: string;
  size: string;
  priceJod: number;
  stock: number;
  image: string | null;
};

/** Delivery fee in Amman and in the other governorates. */
export type DeliveryFees = { amman: number; other: number };

/** Live prices and stock for the variants in a bag. Unknown or inactive variants are left out. */
export async function getBagSnapshot(variantIds: string[], locale: "en" | "ar"): Promise<{ items: BagItem[]; fees: DeliveryFees }> {
  const ids = new Set(variantIds.slice(0, 50).map(String));
  const [products, settings] = await Promise.all([getAllProducts(), getSettings()]);
  const items: BagItem[] = [];
  for (const p of products) {
    for (const v of p.variants) {
      if (!ids.has(v.id)) continue;
      const c = p.colors.find((x) => x.slug === v.color);
      if (!c) continue;
      items.push({
        variantId: v.id,
        productSlug: p.slug,
        name: p.name[locale],
        colorSlug: c.slug,
        colorName: c.name[locale],
        hex: c.hex,
        size: v.size,
        priceJod: p.priceJod,
        stock: v.stock,
        image: c.images[0]?.url ?? null,
      });
    }
  }
  return { items, fees: { amman: settings.deliveryFeeAmmanJod, other: settings.deliveryFeeJod } };
}

/* ───────────────────────── Place order ───────────────────────── */

export type CheckoutState = {
  status: "idle" | "error";
  /** field → message key under checkout.errors */
  fieldErrors?: Record<string, string>;
  /** message key under checkout.errors, plus values */
  formError?: { key: string; values?: Record<string, string> };
  soldOutVariant?: string;
  /** What the shopper typed, so the form can refill after React resets it. */
  values?: Record<string, string>;
};

const KEPT_FIELDS = ["name", "phone", "email", "governorate", "area", "address", "notes", "cliqReference"] as const;

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

export async function placeOrder(prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const values = Object.fromEntries(KEPT_FIELDS.map((k) => [k, String(form.get(k) ?? "").slice(0, 300)]));
  const result = await placeOrderInner(form);
  return { ...result, values };
}

async function placeOrderInner(form: FormData): Promise<CheckoutState> {
  if (previewMode()) return { status: "error", formError: { key: "preview" } };
  // Honeypot: real shoppers never see or fill this field.
  if (String(form.get("company") ?? "").trim()) return { status: "error", formError: { key: "generic" } };

  let lines: unknown;
  try {
    lines = JSON.parse(String(form.get("lines") ?? "[]"));
  } catch {
    lines = [];
  }

  const parsed = orderInput.safeParse({
    locale: form.get("locale"),
    name: form.get("name"),
    phone: form.get("phone"),
    email: form.get("email") ?? "",
    governorate: form.get("governorate"),
    area: form.get("area"),
    address: form.get("address"),
    notes: form.get("notes") ?? "",
    payment: form.get("payment"),
    cliqReference: form.get("cliqReference") ?? "",
    lines,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "form");
      fieldErrors[field] ??= issue.message;
    }
    if (fieldErrors.lines) return { status: "error", formError: { key: "bag" } };
    return { status: "error", fieldErrors };
  }
  const input = parsed.data;

  // Rate limits: per IP and per phone number.
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!rateLimit(`ip:${ip}`, 8, 10 * 60_000) || !rateLimit(`phone:${input.phone}`, 4, 10 * 60_000)) {
    return { status: "error", formError: { key: "rateLimited" } };
  }

  // Optional CliQ screenshot, stored privately.
  let cliqProofUrl: string | undefined;
  const proof = form.get("cliqProof");
  if (input.payment === "cliq" && proof instanceof File && proof.size > 0) {
    if (proof.size > MAX_PROOF_BYTES || !IMAGE_TYPES.includes(proof.type)) {
      return { status: "error", fieldErrors: { cliqProof: "cliqProof" } };
    }
    try {
      cliqProofUrl = await uploadFile("cliq-proofs", proof);
    } catch (e) {
      console.error("[cliq proof upload]", e); // the order still goes through; the reference is enough
    }
  }

  let placed;
  try {
    placed = await placeOrderInDb({ ...input, cliqProofUrl });
  } catch (e) {
    if (e instanceof OutOfStockError) {
      const products = await getAllProducts();
      for (const p of products) {
        const v = p.variants.find((x) => x.sku === e.sku || x.id === e.sku);
        if (v) {
          const c = p.colors.find((x) => x.slug === v.color);
          return {
            status: "error",
            soldOutVariant: v.id,
            formError: {
              key: v.stock > 0 ? "notEnough" : "soldOut",
              values: { item: `${p.name[input.locale]} – ${c?.name[input.locale] ?? ""} – ${v.size}`, count: String(v.stock) },
            },
          };
        }
      }
      return { status: "error", formError: { key: "soldOutGeneric" } };
    }
    console.error(e);
    return { status: "error", formError: { key: "generic" } };
  }

  // Notify the owner; a failed email never blocks the order.
  try {
    const order = await getOrderByPublicId(placed.publicId);
    if (order) await notifyOwnerOfOrder(order, site.url);
  } catch (e) {
    console.error("[order email]", e);
  }

  redirect(`/${input.locale}/order/${placed.publicId}?placed=1`);
}
