"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const DISMISS_KEY = "hum_locale_suggest_dismissed";

/**
 * Suggests the other language when the browser prefers it. Never redirects.
 * Hidden once the shopper has picked a language or dismissed it. It floats at the bottom
 * instead of sitting above the header, so appearing after load never moves the page.
 */
export function LocaleSuggest() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations("localeSuggest");
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(DISMISS_KEY)) return;
    } catch {
      /* ignore */
    }
    const prefersAr = navigator.languages?.some((l) => l.toLowerCase().startsWith("ar")) ?? false;
    const target = prefersAr ? "ar" : "en";
    if (target !== locale) setShow(true);
  }, [locale]);

  if (!show) return null;
  const other = locale === "en" ? "ar" : "en";

  const dismiss = () => {
    setShow(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      role="region"
      aria-label={t("text")}
      lang={other}
      dir={other === "ar" ? "rtl" : "ltr"}
      className="locale-suggest fixed start-4 end-[88px] bottom-[max(20px,env(safe-area-inset-bottom))] z-40 rounded-[14px] border-[1.5px] border-mist bg-paper md:end-auto md:start-[var(--margin)] md:w-[26rem]"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 text-meta">
        <p className="w-full">{t("text")}</p>
        <Link href={pathname} locale={other} className="link font-medium" onClick={dismiss}>
          {t("action")}
        </Link>
        <button type="button" onClick={dismiss} className="ms-auto min-h-11 text-stone hover:text-ink" lang={locale}>
          {t("dismiss")}
        </button>
      </div>
    </div>
  );
}
