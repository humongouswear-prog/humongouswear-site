import { z } from "zod";
import { normaliseJordanMobile } from "./phone";

export const GOVERNORATES = [
  "Amman", "Irbid", "Zarqa", "Balqa", "Mafraq", "Jerash", "Ajloun", "Madaba", "Karak", "Tafilah", "Maan", "Aqaba",
] as const;

/** Error values are message keys under "checkout.errors". */
export const orderInput = z.object({
  locale: z.enum(["en", "ar"]),
  name: z.string().trim().min(2, "name").max(80, "name"),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = normaliseJordanMobile(v);
      if (!n) ctx.addIssue({ code: "custom", message: "phone" });
      return n ?? "";
    }),
  email: z.union([z.literal(""), z.email("email").max(120, "email")]).optional().default(""),
  governorate: z.enum(GOVERNORATES, { error: "governorate" }),
  area: z.string().trim().min(2, "area").max(80, "area"),
  address: z.string().trim().min(4, "address").max(200, "address"),
  notes: z.string().trim().max(300, "notes").optional().default(""),
  payment: z.enum(["cod", "cliq"], { error: "payment" }),
  cliqReference: z.string().trim().max(60, "cliqReference").optional().default(""),
  lines: z
    .array(z.object({ variantId: z.string().min(1).max(80), qty: z.number().int().min(1).max(20) }), { error: "bag" })
    .min(1, "bag")
    .max(30, "bag"),
});
export type OrderInput = z.infer<typeof orderInput>;
