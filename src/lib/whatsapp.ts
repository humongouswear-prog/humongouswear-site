import { site } from "./site";

/** Every WhatsApp link on the site goes through here (brief §5.12). */
export function waLink(message?: string, number: string = site.whatsappNumber): string {
  const base = `https://wa.me/${number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** 962797233886 → +962 79 723 3886 */
export function formatWhatsApp(n: string): string {
  const d = n.replace(/\D/g, "");
  const m = /^962(\d{2})(\d{3})(\d{4})$/.exec(d);
  return m ? `+962 ${m[1]} ${m[2]} ${m[3]}` : `+${d}`;
}
