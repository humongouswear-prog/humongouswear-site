import type { Metadata } from "next";
import { JsonLd, pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { InstagramIcon, WhatsAppIcon } from "@/components/brand/icons";
import { ContactForm } from "@/components/contact/ContactForm";
import { legalValues } from "@/components/legal/LegalPage";
import { getSettings } from "@/lib/data/settings";
import { waLink } from "@/lib/whatsapp";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return pageMeta({ locale: locale as Locale, path: "/contact", title: t("metaTitle"), description: t("metaDescription") });
}

const FAQ = [
  { key: "delivery" },
  { key: "cod" },
  { key: "cliq" },
  { key: "exchanges", href: "/delivery-returns" },
  { key: "sizing", href: "/size-guide" },
] as const;

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, tWa, settings, values] = await Promise.all([
    getTranslations("contact"),
    getTranslations("whatsapp"),
    getSettings(),
    legalValues(locale),
  ]);
  const { fee, amman, eta, alias } = values;

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: FAQ.map(({ key }) => ({
      "@type": "Question",
      name: t(`faq.${key}.q`),
      acceptedAnswer: {
        "@type": "Answer",
        text: t.markup(`faq.${key}.a`, { fee, amman, eta, alias, link: (c) => c }).replace(/[⁦⁩]/g, ""),
      },
    })),
  };

  return (
    <div className="site pt-10 md:pt-16">
      <JsonLd data={faqLd} />

      <div className="grid-12 gap-y-16">
        <div className="col-span-12 md:col-span-5">
          <h1 className="text-h1 font-extralight">{t("title")}</h1>
          <p className="measure mt-6 text-lead">{t("lead")}</p>

          <a href={waLink(tWa("contact"), settings.whatsapp)} className="btn btn-primary mt-10">
            <WhatsAppIcon className="size-5" />
            {t("whatsapp")}
          </a>
          <ul className="mt-8 flex flex-col gap-1">
            <li>
              <a href={`https://ig.me/m/${site.instagramHandle}`} className="link inline-flex min-h-11 items-center gap-2" rel="me">
                <InstagramIcon className="size-5" />
                {t("instagram")}
              </a>
            </li>
            <li>
              <a href={`mailto:${site.email}`} className="link inline-flex min-h-11 items-center break-all" aria-label={`${t("email")}: ${site.email}`}>
                <bdi dir="ltr">{site.email}</bdi>
              </a>
            </li>
          </ul>
        </div>

        <section aria-labelledby="form-title" className="col-span-12 md:col-span-6 md:col-start-7 md:pt-4">
          <h2 id="form-title" className="text-h4 font-extralight">
            {t("form.title")}
          </h2>
          <p className="mt-3 mb-8 text-stone">{t("form.body")}</p>
          <ContactForm />
        </section>
      </div>

      <section aria-labelledby="faq-title" className="mt-[clamp(80px,10vw,160px)] max-w-[48rem]">
        <h2 id="faq-title" className="text-h2 font-extralight">
          {t("faqTitle")}
        </h2>
        <div className="mt-8 divide-y divide-mist border-y border-mist md:mt-10">
          {FAQ.map((f) => (
            <details key={f.key} className="group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lead [&::-webkit-details-marker]:hidden">
                {t(`faq.${f.key}.q`)}
                <span aria-hidden="true" className="relative size-4 shrink-0">
                  <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-ink" />
                  <span className="absolute inset-y-0 start-1/2 w-[1.5px] -translate-x-1/2 bg-ink transition-transform group-open:scale-y-0 rtl:translate-x-1/2" />
                </span>
              </summary>
              <p className="measure pb-6 text-stone">
                {t.rich(`faq.${f.key}.a`, {
                  fee,
                  amman,
                  eta,
                  alias,
                  link: (chunks) =>
                    "href" in f ? (
                      <Link href={f.href} className="link text-ink">
                        {chunks}
                      </Link>
                    ) : (
                      chunks
                    ),
                })}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
