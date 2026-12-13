import { getTranslations } from "next-intl/server";
import { InstagramIcon } from "@/components/brand/icons";
import { getFeedPosts } from "@/lib/instagram";
import { site } from "@/lib/site";

/** The page's only colour band (lilac). Live Instagram feed when configured, else the owner's manual list. */
export async function InstagramBand() {
  const t = await getTranslations("home.instagram");
  const { posts: saved } = await getFeedPosts();
  // Until the owner adds posts, show six labelled placeholders.
  const posts = saved.length
    ? saved
    : Array.from({ length: 6 }, (_, i) => ({ id: `placeholder-${i}`, permalink: site.instagramUrl, imageUrl: null as string | null }));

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
          {posts.map((p) => (
            <li key={p.id}>
              <a
                href={p.permalink}
                className="relative flex aspect-square items-end justify-center overflow-hidden bg-mist"
                aria-label={t("postLabel")}
              >
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
                ) : null}
              </a>
            </li>
          ))}
        </ul>
        {posts.some((p) => !p.imageUrl) && <p className="mt-4 text-meta text-ink">{t("placeholderNote")}</p>}
      </div>
    </section>
  );
}
