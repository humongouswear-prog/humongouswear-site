"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useWaLink } from "@/components/SiteSettings";

/** Shown when a page fails to render. Says what to do next; never shows technical details. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("error");
  const wa = useWaLink();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="site pt-16 md:pt-28">
      <div className="max-w-[40rem]">
        <h1 className="text-h1 font-extralight">{t("title")}</h1>
        <p className="measure mt-6 text-lead text-stone">{t("body")}</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">
            {t("retry")}
          </button>
          <a href={wa(t("whatsapp", { ref: error.digest ?? "" }))} className="btn btn-secondary">
            {t("contact")}
          </a>
          <Link href="/" className="link inline-flex min-h-11 items-center">
            {t("home")}
          </Link>
        </div>
      </div>
    </section>
  );
}
