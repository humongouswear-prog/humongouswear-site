import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { Hippo } from "@/components/brand/Hippo";
import { Wordmark } from "@/components/brand/Wordmark";
import { PhotoFrame } from "@/components/ui/PhotoFrame";
import { TankArt } from "@/components/product/TankArt";
import { getSettings } from "@/lib/data/settings";

/*
 * Runs before first paint: plays the intro once per session, never under reduced motion.
 * The attribute is removed afterwards so client-side returns to "/" don't replay it.
 */
const introScript = `try{var d=document.documentElement;if(!sessionStorage.getItem("hum_intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.intro="play";sessionStorage.setItem("hum_intro","1");setTimeout(function(){delete d.dataset.intro},1600)}}catch(e){}`;

/**
 * The waterline moment (brief §3.1, §3.4). The photo sits above the line; the hippo surfaces
 * at its inline end until its eyes clear the water; the wordmark lies below at full width.
 */
export async function Hero({ locale }: { locale: Locale }) {
  const t = await getTranslations("home.hero");
  const tb = await getTranslations("brand");
  const img = (await getSettings()).home.heroImage;

  return (
    <section aria-labelledby="hero-title" className="pt-2 md:pt-4">
      <script dangerouslySetInnerHTML={{ __html: introScript }} />
      <div className="site">
        <div className="relative">
          <PhotoFrame
            src={img?.url}
            alt={img?.alt[locale] ?? ""}
            placeholder={t("photoPlaceholder")}
            priority
            className="h-[62svh] min-h-[380px] md:min-h-0 md:h-[clamp(320px,calc(100svh-var(--header-h)-36px-17.7vw-210px),760px)]"
          >
            <TankArt color="#000000" className="absolute start-[5%] bottom-0 h-[50%] w-auto md:start-[18%] md:h-[86%]" />
          </PhotoFrame>
          {/* Only what is above the water shows: ears, head, eyes. */}
          <div
            className="pointer-events-none absolute end-[7%] bottom-0 w-[clamp(132px,17vw,260px)] overflow-hidden"
            style={{ aspectRatio: "225 / 62" }}
          >
            <div className="hero-hippo">
              <Hippo variant="purple" className="block h-auto w-full" />
            </div>
          </div>
        </div>
      </div>

      <hr className="waterline hero-line" />

      <div className="site hero-after">
        <h1 id="hero-title" className="pt-[clamp(14px,2.4vw,36px)]">
          <Wordmark title="Humongous" className="block h-auto w-full" />
        </h1>
        <div className="mt-6 flex flex-col gap-6 md:mt-8 md:flex-row md:items-end md:justify-between">
          <p className="text-h4 font-extralight">{tb("slogan")}</p>
          <Link href="/shop" className="btn btn-primary self-start md:self-auto">
            {t("cta")}
          </Link>
        </div>
      </div>
    </section>
  );
}
