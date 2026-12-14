import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { Hippo } from "@/components/brand/Hippo";
import { InstagramIcon } from "@/components/brand/icons";
import { PhotoFrame } from "@/components/ui/PhotoFrame";
import { getSettings } from "@/lib/data/settings";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return pageMeta({ locale: locale as Locale, path: "/about", title: t("metaTitle"), description: t("metaDescription") });
}

const VALUES = ["training", "jordan", "honest"] as const;

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const tIg = await getTranslations("home.instagram");
  const img = (await getSettings()).home.storyImage;

  return (
    <div className="page-about">
      <header className="site pt-10 md:pt-16">
        <h1 className="max-w-[16ch] text-h1 font-extralight">{t("title")}</h1>
        <p className="measure mt-8 text-lead md:mt-10">{t("story")}</p>
      </header>

      <div className="site mt-12 md:mt-16">
        <PhotoFrame
          src={img?.url}
          alt={img?.alt[locale] ?? ""}
          placeholder={t("photoPlaceholder")}
          className="aspect-[4/5] md:aspect-[16/8]"
          sizes="(min-width: 1440px) 1360px, 100vw"
        />
      </div>

      {/* The waterline: the hippo shows above it; what it means sits underneath, out of sight. */}
      <section aria-labelledby="hippo-title" className="site mt-[clamp(80px,10vw,160px)]">
        <Hippo variant="purple" className="ms-[8%] block h-16 w-auto md:h-24" />
        <hr className="waterline" />
        <div className="grid-12 gap-y-12 pt-10 md:pt-14">
          <div className="col-span-12 md:col-span-5">
            <h2 id="hippo-title" className="text-h3 font-extralight">
              {t("hippoTitle")}
            </h2>
            <p className="measure mt-6 text-lead">{t("hippoBody")}</p>
          </div>
          <div className="col-span-12 md:col-span-5 md:col-start-8">
            <h2 className="text-h3 font-extralight">{t("sloganTitle")}</h2>
            <p className="measure mt-6 text-lead">{t("sloganBody")}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="values-title" className="site mt-[clamp(80px,10vw,160px)]">
        <h2 id="values-title" className="text-h2 font-extralight">
          {t("valuesTitle")}
        </h2>
        <ul className="mt-10 grid gap-10 md:mt-14 md:grid-cols-3 md:gap-12">
          {VALUES.map((k) => (
            <li key={k}>
              <h3 className="text-h5 font-light">{t(`values.${k}.title`)}</h3>
              <p className="mt-3 text-stone">{t(`values.${k}.body`)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-14 flex flex-wrap gap-3 md:mt-16">
          <Link href="/shop" className="btn btn-primary">
            {t("shop")}
          </Link>
          <a href={site.instagramUrl} className="btn btn-secondary" rel="me">
            <InstagramIcon className="size-5" />
            {tIg("follow")} <bdi dir="ltr">@{site.instagramHandle}</bdi>
          </a>
        </div>
      </section>
    </div>
  );
}
