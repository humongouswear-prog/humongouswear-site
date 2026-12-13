import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { WhatsAppIcon } from "@/components/brand/icons";
import { waLink } from "@/lib/whatsapp";
import { getSettings } from "@/lib/data/settings";

/** Mobile only: "Shop the drop" plus WhatsApp, pinned to the bottom (brief §3.4). */
export async function HomeStickyBar() {
  const t = await getTranslations();
  const { whatsapp } = await getSettings();
  return (
    <div className="home-sticky fixed inset-x-0 bottom-0 z-30 border-t border-mist bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="site flex gap-3 py-3">
        <Link href="/shop" className="btn btn-primary flex-1">
          {t("home.hero.cta")}
        </Link>
        <a
          href={waLink(t("whatsapp.general", { url: "" }).trim(), whatsapp)}
          aria-label={t("whatsapp.fab")}
          className="btn btn-secondary w-12 shrink-0 px-0"
        >
          <WhatsAppIcon className="size-5" />
        </a>
      </div>
    </div>
  );
}
