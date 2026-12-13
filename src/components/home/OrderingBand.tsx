import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { formatPrice } from "@/lib/format";
import { getSettings } from "@/lib/data/settings";
import { waLink } from "@/lib/whatsapp";

export async function OrderingBand() {
  const t = await getTranslations("home.ordering");
  const locale = (await getLocale()) as Locale;
  const settings = await getSettings();
  const fee = formatPrice(settings.deliveryFeeJod, locale);
  const amman = formatPrice(settings.deliveryFeeAmmanJod, locale);

  const items = [
    { title: t("codTitle"), body: t("codBody") },
    { title: t("cliqTitle"), body: t("cliqBody", { alias: settings.cliqAlias }) },
    { title: t("deliveryTitle"), body: t("deliveryBody", { fee, amman, eta: settings.deliveryEta[locale] }) },
  ];

  return (
    <section aria-labelledby="ordering-title" className="site pt-[clamp(80px,10vw,160px)]">
      <h2 id="ordering-title" className="text-h3">
        {t("title")}
      </h2>
      <div className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-4">
        {items.map((i) => (
          <div key={i.title}>
            <h3 className="text-h5">{i.title}</h3>
            <p className="mt-2 text-stone">{i.body}</p>
          </div>
        ))}
        <div>
          <h3 className="text-h5">{t("waTitle")}</h3>
          <p className="mt-2 text-stone">{t("waBody")}</p>
          <a href={waLink(t("waMessage"), settings.whatsapp)} className="btn btn-secondary mt-5">
            {t("waCta")}
          </a>
        </div>
      </div>
    </section>
  );
}
