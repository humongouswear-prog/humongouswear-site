import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { PhotoFrame } from "@/components/ui/PhotoFrame";
import { getSettings } from "@/lib/data/settings";

export async function StorySplit({ locale }: { locale: Locale }) {
  const t = await getTranslations("home.story");
  const img = (await getSettings()).home.storyImage;

  return (
    <section aria-labelledby="story-title" className="site pt-[clamp(80px,10vw,160px)]">
      <div className="grid-12 gap-y-10">
        <PhotoFrame
          src="/black%20dash%20tank%20dash%20model.PNG"
          alt={img?.alt[locale] ?? ""}
          placeholder={t("photoPlaceholder")}
          className="col-span-12 aspect-[4/5] md:col-span-7 md:aspect-[5/6]"
          sizes="(min-width: 768px) 58vw, 100vw"
        />
        <div className="col-span-12 self-end md:col-span-4 md:col-start-9">
          <h2 id="story-title" className="text-h3">
            {t("title")}
          </h2>
          <p className="measure mt-6 text-lead">{t("body")}</p>
          <p className="mt-6 text-stone">{t("madeIn")}</p>
          <Link href="/about" className="link mt-8 inline-block py-2 font-medium">
            {t("cta")}
          </Link>
        </div>
      </div>
    </section>
  );
}
