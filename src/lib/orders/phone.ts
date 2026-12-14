/**
 * Jordanian mobile numbers: 07[789]XXXXXXX. Accepts spaces, dashes, and +962 / 00962 / 962 prefixes.
 * Returns the normalised +9627XXXXXXXX form, or null if it isn't a Jordanian mobile.
 */
export function normaliseJordanMobile(input: string): string | null {
  let d = input.replace(/[\s\-().]/g, "");
  // Arabic-Indic and Persian digits → Western, in case a phone keyboard sends them.
  d = d.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0));
  if (d.startsWith("+962")) d = "0" + d.slice(4);
  else if (d.startsWith("00962")) d = "0" + d.slice(5);
  else if (d.startsWith("962")) d = "0" + d.slice(3);
  else if (/^7[789]\d{7}$/.test(d)) d = "0" + d;
  return /^07[789]\d{7}$/.test(d) ? `+962${d.slice(1)}` : null;
}

/** +962791234567 → 079 123 4567 */
export function formatJordanMobile(e164: string): string {
  const local = "0" + e164.replace(/^\+962/, "");
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}
