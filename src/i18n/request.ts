import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { cookies } from "next/headers";
import { routing } from "./routing";

export const ADMIN_LOCALE_COOKIE = "hum_admin_locale";

export default getRequestConfig(async ({ locale: explicit, requestLocale }) => {
  let requested = explicit ?? (await requestLocale);
  // Pages outside /[locale] (the admin) use the admin's own language choice.
  if (!requested) requested = (await cookies()).get(ADMIN_LOCALE_COOKIE)?.value;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: "Asia/Amman",
  };
});
