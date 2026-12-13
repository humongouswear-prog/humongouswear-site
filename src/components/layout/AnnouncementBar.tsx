import { getLocale, getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/data/settings";
import { formatPrice } from "@/lib/format";
import type { Locale } from "@/i18n/routing";

/** Owner-editable in the admin: on/off, and optional custom text (otherwise the delivery line). */
export async function AnnouncementBar() {
  const settings = await getSettings();
  if (!settings.announcement.enabled) return null;
  const t = await getTranslations("announcement");
  const locale = (await getLocale()) as Locale;
  const text = settings.announcement.text?.[locale] || t("delivery", { amman: formatPrice(settings.deliveryFeeAmmanJod, locale) });
  return (
    <div className="bg-mist">
      <p className="site py-2 text-meta">{text}</p>
    </div>
  );
}
