import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Hippo } from "@/components/brand/Hippo";
import { getSettings } from "@/lib/data/settings";
import { formatWhatsApp } from "@/lib/whatsapp";
import { site } from "@/lib/site";
import { waLink } from "@/lib/whatsapp";

export async function Footer() {
  const settings = await getSettings();
  const t = await getTranslations();
  const locale = await getLocale();
  const year = new Date().getFullYear();

  const groups: { heading: string; links: { href: string; label: string; external?: boolean }[] }[] = [
    {
      heading: t("footer.shopHeading"),
      links: [
        { href: "/shop", label: t("nav.shopAll") },
        { href: "/size-guide", label: t("footer.sizeGuide") },
        { href: "/delivery-returns", label: t("footer.delivery") },
      ],
    },
    {
      heading: t("footer.brandHeading"),
      links: [
        { href: "/about", label: t("nav.about") },
        { href: "/contact", label: t("nav.contact") },
        { href: "/privacy", label: t("footer.privacy") },
        { href: "/terms", label: t("footer.terms") },
      ],
    },
  ];

  return (
    <footer className="mt-auto pt-24 md:pt-32">
      <div className="site">
        {/* Hippo surfacing on the waterline */}
        <Hippo variant="purple" className="footer-hippo ms-[8%] block h-14 w-auto md:h-20" />
        <hr className="waterline" />

        <div className="grid-12 gap-y-12 pt-10 pb-12 md:pt-14">
          <p className="col-span-12 text-h3 font-extralight leading-tight md:col-span-5">
            {t("brand.slogan")}
          </p>

          {groups.map((g) => (
            <nav key={g.heading} aria-label={g.heading} className="col-span-6 md:col-span-2">
              <h2 className="mb-3 text-meta font-normal tracking-normal text-stone">{g.heading}</h2>
              <ul>
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex min-h-11 items-center hover:text-hippo">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-12 md:col-span-3">
            <h2 className="mb-3 text-meta font-normal tracking-normal text-stone">
              {t("footer.followHeading")}
            </h2>
            <ul>
              <li>
                <a href={site.instagramUrl} className="inline-flex min-h-11 items-center hover:text-hippo" rel="me">
                  {t("footer.instagram")} <bdi dir="ltr">@{site.instagramHandle}</bdi>
                </a>
              </li>
              <li>
                <a href={waLink(undefined, settings.whatsapp)} className="inline-flex min-h-11 items-center hover:text-hippo">
                  {t("footer.whatsapp")} <bdi dir="ltr" className="tabular">{formatWhatsApp(settings.whatsapp)}</bdi>
                </a>
              </li>
              <li>
                <a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center break-all hover:text-hippo">
                  <bdi dir="ltr">{site.email}</bdi>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-mist py-6 text-meta text-stone">
          <p>{t("brand.madeIn")}</p>
          <p lang={locale}>{t("footer.copyright", { year })}</p>
        </div>
      </div>
    </footer>
  );
}
