import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getSettings } from "@/lib/data/settings";
import { formatPrice } from "@/lib/format";
import { formatWhatsApp } from "@/lib/whatsapp";
import { site } from "@/lib/site";
import { pageMeta } from "@/lib/seo";

export type LegalKey = "delivery" | "privacy" | "terms";
type Section = { title: string; body: string[] };

/** When the policy text last changed. Update it whenever the wording changes. */
const UPDATED = "2026-12-10";

const HREF: Record<LegalKey, string> = { delivery: "/delivery-returns", privacy: "/privacy", terms: "/terms" };

/** Left-to-right isolate, so numbers and Latin text keep their order inside Arabic sentences. */
const ltr = (s: string) => `⁦${s}⁩`;

/** Fills {fee} (other governorates), {amman}, {eta}, {alias}, {whatsapp} and {email} from the admin settings. */
export async function legalValues(locale: Locale) {
  const s = await getSettings();
  return {
    fee: formatPrice(s.deliveryFeeJod, locale),
    amman: formatPrice(s.deliveryFeeAmmanJod, locale),
    eta: s.deliveryEta[locale],
    alias: ltr(s.cliqAlias),
    whatsapp: ltr(formatWhatsApp(s.whatsapp)),
    email: ltr(site.email),
  };
}

export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m);

export async function legalMetadata(page: LegalKey, locale: Locale) {
  const t = await getTranslations({ locale, namespace: "legal" });
  return pageMeta({
    locale,
    path: HREF[page],
    title: t(`${page}.title`),
    description: fill(t.raw(`${page}.metaDescription`) as string, await legalValues(locale)).replace(/[\u2066\u2069]/g, ""),
  });
}

export async function LegalPage({ page, locale }: { page: LegalKey; locale: Locale }) {
  const t = await getTranslations("legal");
  const values = await legalValues(locale);
  const sections = t.raw(`${page}.sections`) as Section[];
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-JO-u-nu-latn" : "en-GB", { dateStyle: "long" }).format(
    new Date(`${UPDATED}T12:00:00Z`),
  );
  const others = (Object.keys(HREF) as LegalKey[]).filter((k) => k !== page);

  return (
    <article className="site pt-10 md:pt-16">
      <div className="max-w-[42rem]">
        <h1 className="text-h1 font-extralight">{t(`${page}.title`)}</h1>
        <p className="mt-6 text-meta text-stone">{t("updated", { date })}</p>

        {sections.map((s, i) => (
          <section key={i} aria-labelledby={`s-${i}`} className="mt-12 md:mt-14">
            <h2 id={`s-${i}`} className="text-h4 font-extralight">
              {s.title}
            </h2>
            {s.body.map((p, j) => (
              <p key={j} className="measure mt-4 text-lead">
                {fill(p, values)}
              </p>
            ))}
          </section>
        ))}

        <nav aria-labelledby="related" className="mt-16 md:mt-20">
          <h2 id="related" className="text-meta font-normal text-stone">
            {t("related")}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
            {others.map((k) => (
              <li key={k}>
                <Link href={HREF[k]} className="link inline-block py-2">
                  {t(`${k}.title`)}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/contact" className="link inline-block py-2">
                {(await getTranslations("nav"))("contact")}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </article>
  );
}
