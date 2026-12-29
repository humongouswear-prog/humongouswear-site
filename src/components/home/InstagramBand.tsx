import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { InstagramIcon } from "@/components/brand/icons";
import { getProduct } from "@/lib/data/catalog";
import { getFeedPosts } from "@/lib/instagram";
import { site } from "@/lib/site";
import { SECOND_DROP_SLUG } from "./SecondDrop";

/** The page's only colour band (lilac). Live Instagram feed when configured, else the owner's manual list. */
export async function InstagramBand() {
  const t = await getTranslations("home.instagram");
  const { posts: saved } = await getFeedPosts();
  // Until the owner adds posts, show six labelled placeholders.
  const posts = saved.length
    ? saved
    : Array.from({ length: 6 }, (_, i) => ({ id: `placeholder-${i}`, permalink: site.instagramUrl, imageUrl: null as string | null }));

  // Boxes without a photo show the sports bra: every colour from the front, then from the back.
  const locale = (await getLocale()) as Locale;
  const colors = (await getProduct(SECOND_DROP_SLUG))?.colors ?? [];
  const fillers = [0, 1].flatMap((n) => colors.flatMap((c) => c.images[n] ?? []));
  const boxes = posts.map((p) => ({ ...p, filler: p.imageUrl ? undefined : fillers.shift() }));

  return (
    <section aria-labelledby="ig-title" className="mt-[clamp(80px,10vw,160px)] bg-lilac">
      <div className="site py-[clamp(56px,7vw,112px)]">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="ig-title" className="text-h2 text-paper">
              <bdi dir="ltr">@{site.instagramHandle}</bdi>
            </h2>
            <p className="measure mt-3 text-lead text-ink">{t("body")}</p>
          </div>
          <a href={site.instagramUrl} className="btn btn-primary self-start md:self-auto" rel="me">
            <InstagramIcon className="size-5" />
            {t("follow")} <bdi dir="ltr">@{site.instagramHandle}</bdi>
          </a>
        </div>

        <ul className="mt-10 grid grid-cols-3 gap-2 md:mt-14 md:grid-cols-6 md:gap-3">
          {boxes.map((p) => (
            <li key={p.id}>
              <a
                href={p.permalink}
                className="relative flex aspect-square items-end justify-center overflow-hidden bg-mist"
                aria-label={p.filler ? t("photoLabel", { photo: p.filler.alt[locale] }) : t("postLabel")}
              >
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
                ) : p.filler ? (
                  <Image src={p.filler.url} alt="" fill sizes="(min-width: 768px) 17vw, 33vw" className="object-cover" />
                ) : null}
              </a>
            </li>
          ))}
        </ul>
        {boxes.some((p) => !p.imageUrl && !p.filler) && <p className="mt-4 text-meta text-ink">{t("placeholderNote")}</p>}
      </div>
    </section>
  );
}
