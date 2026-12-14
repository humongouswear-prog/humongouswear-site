import "server-only";
import { cache } from "react";
import { getDb } from "@/lib/db";
import type { L10n } from "./types";

export type HomeImage = { url: string; alt: L10n } | null;

export type StoreSettings = {
  whatsapp: string;
  cliqAlias: string;
  /** Fee for every governorate except Amman. */
  deliveryFeeJod: number;
  deliveryFeeAmmanJod: number;
  deliveryEta: L10n;
  announcement: { enabled: boolean; text: L10n | null };
  home: { heroImage: HomeImage; storyImage: HomeImage; featuredSlug: string | null };
};

const DEFAULTS: StoreSettings = {
  whatsapp: "962797233886",
  cliqAlias: "HUMONGOUS",
  deliveryFeeJod: 3,
  deliveryFeeAmmanJod: 2,
  deliveryEta: { en: "1–3 working days", ar: "1–3 أيام عمل" },
  announcement: { enabled: true, text: null },
  home: { heroImage: null, storyImage: null, featuredSlug: "muscle-tank" },
};

/** Business settings the owner edits in the admin (brief §7). Missing keys fall back to defaults. */
export const getSettings = cache(async (): Promise<StoreSettings> => {
  const db = await getDb();
  const rows = await db.query<{ key: string; value: unknown }>("select key, value from settings");
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
  const ann = (m.announcement ?? {}) as { enabled?: boolean; text?: L10n | null };
  const home = (m.homepage ?? {}) as Partial<StoreSettings["home"]>;
  return {
    whatsapp: typeof m.whatsapp === "string" ? m.whatsapp : DEFAULTS.whatsapp,
    cliqAlias: typeof m.cliq_alias === "string" ? m.cliq_alias : DEFAULTS.cliqAlias,
    deliveryFeeJod: typeof m.delivery_fee === "number" ? m.delivery_fee : DEFAULTS.deliveryFeeJod,
    deliveryFeeAmmanJod: typeof m.delivery_fee_amman === "number" ? m.delivery_fee_amman : DEFAULTS.deliveryFeeAmmanJod,
    deliveryEta: (m.delivery_eta as L10n) ?? DEFAULTS.deliveryEta,
    announcement: { enabled: ann.enabled ?? true, text: ann.text?.en ? ann.text : null },
    home: { ...DEFAULTS.home, ...home },
  };
});

export type InstagramPost = { id: string; permalink: string; imageUrl: string | null; caption: string | null };

export const getInstagramPosts = cache(async (): Promise<InstagramPost[]> => {
  const db = await getDb();
  const rows = await db.query<{ id: string; permalink: string; image_url: string; caption: string | null }>(
    "select id, permalink, image_url, caption from instagram_posts order by sort, id limit 9",
  );
  return rows.map((r) => ({ id: r.id, permalink: r.permalink, imageUrl: r.image_url || null, caption: r.caption }));
});
