import type { Locale } from "@/i18n/routing";

/** "30 JOD" / "30 د.أ". Always Western digits, so prices never get misread. */
export function formatPrice(amount: number, locale: Locale): string {
  const n = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  }).format(amount);
  return locale === "ar" ? `${n}\u00A0د.أ` : `${n}\u00A0JOD`;
}
