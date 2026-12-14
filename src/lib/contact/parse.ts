import { normaliseJordanMobile } from "@/lib/orders/phone";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** "Phone or email": accept a Jordanian mobile (any digit style) or an email address. */
export function parseContact(raw: string): { kind: "phone"; value: string } | { kind: "email"; value: string } | null {
  const v = raw.trim();
  if (EMAIL.test(v)) return { kind: "email", value: v.toLowerCase() };
  const phone = normaliseJordanMobile(v);
  return phone ? { kind: "phone", value: phone } : null;
}
