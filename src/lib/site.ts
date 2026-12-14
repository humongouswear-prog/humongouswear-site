/**
 * Business facts (brief §1). In phase 3 the editable ones (WhatsApp number, CliQ alias,
 * delivery fee, announcement, ETA) move to the Supabase `settings` table; these are the seeds.
 */
export const site = {
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  instagramHandle: "humongous.wear",
  instagramUrl: "https://instagram.com/humongous.wear",
  whatsappNumber: "962797233886",
  whatsappDisplay: "+962 79 723 3886",
  email: "Humongous.wear@gmail.com",
  cliqAlias: "HUMONGOUS",
} as const;

export const settingsSeed = {
  deliveryFeeJod: 3, // other governorates (owner, 2026-12-10)
  deliveryFeeAmmanJod: 2, // Amman (owner, 2026-12-10)
  deliveryEta: { en: "1–3 working days", ar: "1–3 أيام عمل" }, // OPEN ITEM §13.1
  announcementEnabled: true,
} as const;

