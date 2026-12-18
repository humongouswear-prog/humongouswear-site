import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Hippo } from "@/components/brand/Hippo";
import { Wordmark } from "@/components/brand/Wordmark";

/*
 * Runs before first paint: plays the intro once per session, never under reduced motion.
 * The attribute is removed afterwards so client-side returns to "/" don't replay it.
 */
const introScript = `try{var d=document.documentElement;if(!sessionStorage.getItem("hum_intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.intro="play";sessionStorage.setItem("hum_intro","1");setTimeout(function(){delete d.dataset.intro},1600)}}catch(e){}`;

/**
 * Purple banner, as on the brand's own artwork (hippo-on-purple.png): the original hippo beside
 * the drawn wordmark, then the slogan and the way into the shop. The lockup is always
 * left-to-right so Arabic pages never mirror the logo.
 */
export async function Hero() {
  const t = await getTranslations("home.hero");
  const tb = await getTranslations("brand");

  return (
    <section aria-labelledby="hero-title" className="pt-2 md:pt-4">
      <script dangerouslySetInnerHTML={{ __html: introScript }} />
      <div className="site">
        <div className="hero-banner flex min-h-[clamp(380px,62svh,680px)] flex-col justify-end gap-[clamp(28px,4vw,56px)] bg-lilac px-[clamp(20px,4vw,64px)] pt-[clamp(48px,8vw,120px)] pb-[clamp(24px,4vw,56px)] text-ink">
          <h1 id="hero-title" dir="ltr" className="flex items-end gap-[calc(var(--lockup)*0.16)] self-start [--lockup:clamp(46px,13vw,184px)]">
            <span className="block h-[var(--lockup)] shrink-0 overflow-hidden">
              <span className="hero-hippo block h-full">
                <Hippo variant="purple" className="block h-full w-auto" />
              </span>
            </span>
            <Wordmark
              title="Humongous"
              className="hero-after block h-[calc(var(--lockup)*0.692)] w-auto translate-y-[calc(var(--lockup)*0.185)]"
            />
          </h1>
          <div className="hero-after flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <p className="text-h4 font-extralight">{tb("slogan")}</p>
            <Link href="/shop" className="btn btn-primary self-start md:self-auto">
              {t("cta")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
