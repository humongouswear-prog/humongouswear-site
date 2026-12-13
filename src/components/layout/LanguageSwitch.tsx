"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";

/** EN | ع. Keeps the shopper on the same page (and query) in the other language. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const search = useSearchParams();
  const t = useTranslations("nav");
  const query = Object.fromEntries(search.entries());

  return (
    <nav aria-label={t("language")} className={`flex items-center ${className}`}>
      {(["en", "ar"] as const).map((l, i) => {
        const active = l === locale;
        return (
          <span key={l} className="flex items-center">
            {i > 0 && (
              <span aria-hidden="true" className="px-1 text-stone">
                |
              </span>
            )}
            <Link
              href={{ pathname, query }}
              locale={l}
              lang={l}
              hrefLang={l}
              aria-current={active ? "true" : undefined}
              aria-label={active ? undefined : t("switchToLabel")}
              className={`inline-flex min-h-11 min-w-8 items-center justify-center font-medium ${
                active ? "text-hippo" : "text-ink hover:text-hippo"
              }`}
            >
              {l === "en" ? "EN" : "ع"}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
